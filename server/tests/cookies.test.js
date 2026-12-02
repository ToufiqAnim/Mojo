const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, seedBasics } = require('./helpers');

// Behave like the real production server: strictest cookies, production error handling
useTestDatabase({ nodeEnv: 'production' });

describe('login cookie in production', () => {
  let app;

  before(async () => {
    app = await startApp();
    await seedBasics();
  });
  after(() => app.stop());

  const loginCookie = async () => {
    const res = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'customer@test.example', password: 'Customer1234' }),
    });
    assert.equal(res.status, 200);
    return res.headers.getSetCookie().find((c) => c.startsWith('token='));
  };

  it('is HttpOnly, Secure and SameSite=Strict by default', async () => {
    const cookie = await loginCookie();
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /SameSite=Strict/i);
  });

  it('hides error details from visitors in production', async () => {
    const res = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{broken',
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.error.stack, undefined, 'no stack trace in production');
  });
});

describe('request size limits', () => {
  // Reuses the same server settings; kept in this file so it runs against the production-mode app
  let app;
  before(async () => { app = await startApp(); });
  after(() => app.stop());

  it('rejects an oversized JSON body with 413 instead of buffering it', async () => {
    const big = JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(1.2 * 1024 * 1024) });
    const res = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: big,
    });
    assert.equal(res.status, 413);
    assert.equal((await res.json()).error.code, 'PAYLOAD_TOO_LARGE');
  });

  it('still accepts normal-sized requests', async () => {
    const res = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'x'.repeat(5000) }),
    });
    assert.equal(res.status, 401);
  });
});
