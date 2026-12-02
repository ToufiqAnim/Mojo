/**
 * Shared test helpers (CommonJS).
 *
 * SAFETY: tests never touch your real data. Every test file works in its own throw-away
 * database named `mojo-test-<random>` on the same MongoDB server, and drops it when done.
 * `useTestDatabase()` throws if the database name does not start with that prefix.
 *
 * IMPORTANT: call `useTestDatabase()` BEFORE requiring anything from `src/`
 * (src/config/env.js reads process.env when it is first loaded).
 */
const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const TEST_DB_PREFIX = 'mojo-test-';

/**
 * Point the app at a fresh throw-away database. Returns its name.
 * The MongoDB server comes from MONGODB_URI_TEST if set (e.g. a local mongod or a CI service),
 * otherwise from MONGODB_URI. Only the database NAME is replaced, never your real one.
 */
const useTestDatabase = ({ nodeEnv = 'development' } = {}) => {
  const baseUri = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI;
  if (!baseUri) throw new Error('Set MONGODB_URI_TEST (or MONGODB_URI) so the tests know which MongoDB server to use');

  const dbName = `${TEST_DB_PREFIX}${crypto.randomBytes(4).toString('hex')}`;
  const uri = new URL(baseUri);
  uri.pathname = `/${dbName}`;

  process.env.MONGODB_URI = uri.toString();
  process.env.NODE_ENV = nodeEnv; // 'development' = relaxed rate limits (default); 'production' for cookie/limit tests
  process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
  process.env.CLIENT_URL = 'http://localhost:5173';
  // Never send real emails or call third-party services from tests
  for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']) {
    delete process.env[key];
  }
  return dbName;
};

/** Connect mongoose and start the Express app on a random port. */
const startApp = async () => {
  const mongoose = require('mongoose');
  const app = require('../src/app');

  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  } catch (err) {
    throw new Error(
      `The tests cannot reach MongoDB (${String(err.message).split('\n')[0]}).\n` +
        'Set MONGODB_URI_TEST in server/.env to a server you can reach, for example a local MongoDB:\n' +
        '  MONGODB_URI_TEST=mongodb://127.0.0.1:27017/\n' +
        'The tests only ever create and delete their own "mojo-test-*" databases.'
    );
  }
  const dbName = mongoose.connection.name;
  if (!dbName.startsWith(TEST_DB_PREFIX)) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests against database "${dbName}" (not a ${TEST_DB_PREFIX}* database)`);
  }

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const stop = async () => {
    await new Promise((resolve) => server.close(resolve));
    // Mongoose builds indexes in the background; if the database is dropped first, a late index build
    // quietly re-creates empty collections ("leftover" test databases). Wait for them to finish.
    await Promise.allSettled(Object.values(mongoose.models).map((model) => model.init()));
    if (mongoose.connection.name.startsWith(TEST_DB_PREFIX)) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  };

  return { baseUrl, stop, mongoose };
};

/** Tiny HTTP client with its own cookie jar (one client = one browser). */
const createClient = (baseUrl) => {
  const jar = new Map();

  const storeCookies = (res) => {
    for (const line of res.headers.getSetCookie?.() || []) {
      const [pair] = line.split(';');
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (/expires=Thu, 01 Jan 1970/i.test(line) || value === '') jar.delete(name);
      else jar.set(name, value);
    }
  };

  const request = async (method, url, body, headers = {}) => {
    const res = await fetch(`${baseUrl}${url}`, {
      method,
      redirect: 'manual',
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    storeCookies(res);
    let json = null;
    try { json = await res.json(); } catch { /* empty or non-JSON body */ }
    return { status: res.status, body: json, headers: res.headers };
  };

  return {
    jar,
    get: (url, headers) => request('GET', url, undefined, headers),
    post: (url, body = {}, headers) => request('POST', url, body, headers),
    put: (url, body = {}, headers) => request('PUT', url, body, headers),
    delete: (url, headers) => request('DELETE', url, undefined, headers),
    /** Copy this client's cookies (to simulate the same login on another device) */
    cloneSession: () => {
      const c = createClient(baseUrl);
      for (const [k, v] of jar) c.jar.set(k, v);
      return c;
    },
  };
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Create an admin + a customer, plus a category and a few products. */
const seedBasics = async () => {
  const User = require('../src/models/User');
  const Category = require('../src/models/Category');
  const Product = require('../src/models/Product');

  const admin = await User.create({
    name: 'Test Admin', email: 'admin@test.example', password: 'Admin1234', role: 'admin',
  });
  const customer = await User.create({
    name: 'Test Customer', email: 'customer@test.example', password: 'Customer1234',
  });
  const category = await Category.create({ name: 'Test Drinks', slug: 'test-drinks' });

  const base = { category: category._id, packSize: '24 x 250ml', isActive: true };
  const cola = await Product.create({
    ...base, name: 'Test Cola', slug: 'test-cola', sku: 'T-COLA', price: 18, salePrice: 16, isOnSale: true,
    stock: 50, minOrderCartons: 5,
  });
  const lemon = await Product.create({
    ...base, name: 'Test Lemon', slug: 'test-lemon', sku: 'T-LEMON', price: 12, stock: 10,
  });
  const hidden = await Product.create({
    ...base, name: 'Hidden Product', slug: 'hidden-product', sku: 'T-HIDDEN', price: 9, stock: 10, isActive: false,
  });
  const preorder = await Product.create({
    ...base, name: 'Preorder Item', slug: 'preorder-item', sku: 'T-PRE', stock: 0, isPreorder: true,
  });

  return { admin, customer, category, cola, lemon, hidden, preorder };
};

/** Log a client in. Throws if it fails so test setup problems are obvious. */
const login = async (client, email, password) => {
  const res = await client.post('/auth/login', { email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return res;
};

module.exports = { useTestDatabase, startApp, createClient, sleep, seedBasics, login, TEST_DB_PREFIX };
