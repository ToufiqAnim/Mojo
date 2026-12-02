const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, sleep, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('security and access control', () => {
  let app;
  let data;
  let guest;
  let admin;
  let customer;

  before(async () => {
    app = await startApp();
    data = await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    customer = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(customer, 'customer@test.example', 'Customer1234');
  });
  after(() => app.stop());

  describe('role-based access', () => {
    const adminOnly = [
      ['GET', '/users'],
      ['GET', '/inquiries'],
      ['GET', '/inquiries/stats'],
      ['GET', '/products/admin/all'],
      ['GET', '/newsletter/subscribers'],
      ['GET', '/pages/admin/all'],
      ['GET', '/pages/admin/000000000000000000000000'],
      ['GET', '/reviews/pending'],
      ['PUT', '/settings'],
      ['POST', '/categories'],
      ['POST', '/pages'],
      ['POST', '/products'],
    ];

    it('asks anonymous visitors to log in for every admin endpoint', async () => {
      for (const [method, url] of adminOnly) {
        const res = await guest[method.toLowerCase()](url, ...(method === 'GET' ? [] : [{}]));
        assert.equal(res.status, 401, `${method} ${url} should need a login`);
      }
    });

    it('refuses customers on every admin endpoint', async () => {
      for (const [method, url] of adminOnly) {
        const res = await customer[method.toLowerCase()](url, ...(method === 'GET' ? [] : [{}]));
        assert.equal(res.status, 403, `${method} ${url} should be admin-only`);
      }
    });

    it('lets customers use only their own account endpoints', async () => {
      assert.equal((await customer.get('/users/profile')).status, 200);
      assert.equal((await guest.get('/users/profile')).status, 401);
    });
  });

  describe('privilege escalation', () => {
    it('ignores a role in profile updates', async () => {
      const res = await customer.put('/users/profile', { name: 'Renamed', role: 'admin' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.role, 'customer');
      assert.equal(res.body.data.user.name, 'Renamed');
    });

    it('stops an admin removing their own admin role and rejects invalid roles', async () => {
      assert.equal((await admin.put(`/users/${data.admin._id}`, { role: 'customer' })).status, 400);
      assert.equal((await admin.put(`/users/${data.customer._id}`, { role: 'superuser' })).status, 400);
    });

    it('lets an admin promote a user, who then gets admin access', async () => {
      const User = require('../src/models/User');
      const temp = await User.create({ name: 'Temp', email: 'temp@test.example', password: 'Temp12345' });
      assert.equal((await admin.put(`/users/${temp._id}`, { role: 'admin' })).status, 200);
      const c = createClient(app.baseUrl);
      await login(c, 'temp@test.example', 'Temp12345');
      assert.equal((await c.get('/inquiries')).status, 200);
    });

    it('does not accept address fields it does not know (mass assignment)', async () => {
      const res = await customer.post('/users/addresses', {
        fullName: 'A B', line1: '1 St', city: 'Toronto', postcode: 'M5V', role: 'admin', _id: '64b000000000000000000000',
      });
      assert.equal(res.status, 201);
      const added = res.body.data.addresses.at(-1);
      assert.notEqual(String(added._id), '64b000000000000000000000');
      assert.equal(added.role, undefined);
    });
  });

  describe('removed online-shop endpoints stay gone', () => {
    it('returns 404 for orders and payments', async () => {
      for (const [method, url] of [
        ['POST', '/orders'], ['GET', '/orders'], ['GET', '/orders/stats'], ['GET', '/orders/my-orders'],
        ['POST', '/payments/create-intent'], ['POST', '/payments/webhook'],
      ]) {
        const res = await admin[method.toLowerCase()](url, ...(method === 'GET' ? [] : [{}]));
        assert.equal(res.status, 404, `${method} ${url} should not exist`);
      }
    });
  });

  describe('reviews are moderated', () => {
    it('ignores isApproved from the client, then shows the review once an admin approves it', async () => {
      const create = await customer.post('/reviews', {
        product: String(data.lemon._id), rating: 5, title: 'Great', comment: 'Tasty', isApproved: true, user: String(data.admin._id),
      });
      assert.equal(create.status, 201);
      const review = create.body.data.review;
      assert.equal(review.isApproved, false);
      assert.equal(String(review.user), String(data.customer._id), 'user comes from the login, not the request');

      const publicBefore = await guest.get(`/reviews/product/${data.lemon._id}`);
      assert.equal(publicBefore.body.data.reviews.length, 0);

      assert.equal((await customer.put(`/reviews/${review._id}/approve`)).status, 403, 'customers cannot self-approve');
      assert.equal((await admin.put(`/reviews/${review._id}/approve`)).status, 200);

      const publicAfter = await guest.get(`/reviews/product/${data.lemon._id}`);
      assert.equal(publicAfter.body.data.reviews.length, 1);

      // product rating is recalculated in the background
      const Product = require('../src/models/Product');
      let rating = 0;
      for (let i = 0; i < 20 && rating !== 5; i++) { await sleep(150); rating = (await Product.findById(data.lemon._id)).averageRating; }
      assert.equal(rating, 5);
    });

    it('allows only one review per user per product and validates ratings', async () => {
      const dup = await customer.post('/reviews', { product: String(data.lemon._id), rating: 4 });
      assert.equal(dup.status, 409);
      assert.equal((await customer.post('/reviews', { product: String(data.cola._id), rating: 9 })).status, 422);
      assert.equal((await customer.post('/reviews', { product: '64b000000000000000000000', rating: 3 })).status, 404);
      assert.equal((await guest.post('/reviews', { product: String(data.cola._id), rating: 3 })).status, 401);
    });
  });

  describe('settings', () => {
    it('validates the WhatsApp number and exposes it publicly once saved', async () => {
      assert.equal((await admin.put('/settings', { whatsappNumber: '+1 416 555 1234' })).status, 422);
      assert.equal((await admin.put('/settings', { whatsappNumber: 'abc' })).status, 422);
      assert.equal((await admin.put('/settings', { whatsappNumber: '14165551234' })).status, 200);
      const pub = await guest.get('/settings');
      assert.equal(pub.body.data.settings.whatsappNumber, '14165551234');
    });

    it('ignores unknown settings fields', async () => {
      const res = await admin.put('/settings', { siteName: 'Mojo Test', evilField: 'x', _id: '64b000000000000000000000' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.settings.evilField, undefined);
      assert.equal(res.body.data.settings.siteName, 'Mojo Test');
    });
  });

  describe('request handling', () => {
    it('returns clean errors for malformed JSON and unknown routes', async () => {
      const bad = await fetch(`${app.baseUrl}/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: '{not json',
      });
      assert.equal(bad.status, 400);
      assert.equal((await guest.get('/definitely-not-a-route')).status, 404);
    });

    it('sets standard security headers', async () => {
      const res = await fetch(`${app.baseUrl}/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.ok(res.headers.get('content-security-policy'));
      assert.equal(res.headers.get('x-powered-by'), null, 'must not advertise Express');
    });

    it('only allows the configured frontend origin (CORS)', async () => {
      const evil = await fetch(`${app.baseUrl}/health`, { headers: { origin: 'https://evil.example' } });
      assert.notEqual(evil.headers.get('access-control-allow-origin'), 'https://evil.example');
      const good = await fetch(`${app.baseUrl}/health`, { headers: { origin: 'http://localhost:5173' } });
      assert.equal(good.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    });

    it('sets the login cookie as httpOnly', async () => {
      const res = await fetch(`${app.baseUrl}/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'customer@test.example', password: 'Customer1234' }),
      });
      const cookie = res.headers.getSetCookie().find((c) => c.startsWith('token='));
      assert.ok(cookie, 'token cookie expected');
      assert.match(cookie, /HttpOnly/i);
    });
  });
});
