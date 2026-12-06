const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient } = require('./helpers');

useTestDatabase(); // also removes any Google keys from the environment

describe('sign-in options', () => {
  let app;
  let guest;

  before(async () => {
    app = await startApp();
    guest = createClient(app.baseUrl);
  });
  after(() => app.stop());

  it('tells the login page that Google sign-in is off when it has no keys', async () => {
    const res = await guest.get('/auth/providers');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.google, false);
  });

  it('refuses the Google routes while it is switched off', async () => {
    assert.equal((await guest.get('/auth/google')).status, 400);
  });
});
