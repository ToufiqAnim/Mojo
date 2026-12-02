const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Website and API on different domains: the deployer sets COOKIE_SAMESITE=none
process.env.COOKIE_SAMESITE = 'none';
const { useTestDatabase, startApp, seedBasics } = require('./helpers');

useTestDatabase({ nodeEnv: 'development' }); // even outside production, "none" must force Secure

describe('COOKIE_SAMESITE=none (website and API on different domains)', () => {
  let app;

  before(async () => {
    app = await startApp();
    await seedBasics();
  });
  after(() => app.stop());

  it('sends SameSite=None and always adds Secure (browsers reject None without it)', async () => {
    const res = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'customer@test.example', password: 'Customer1234' }),
    });
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith('token='));
    assert.match(cookie, /SameSite=None/i);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /HttpOnly/i);
  });

  it('logout clears the cookie with the same attributes, so the browser really removes it', async () => {
    const res = await fetch(`${app.baseUrl}/auth/logout`, { method: 'POST' });
    const cleared = res.headers.getSetCookie().find((c) => c.startsWith('token='));
    assert.match(cleared, /SameSite=None/i);
    assert.match(cleared, /Secure/i);
  });
});
