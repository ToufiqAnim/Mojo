const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login, sleep } = require('./helpers');

useTestDatabase();

describe('auth', () => {
  let app;
  let User;

  before(async () => {
    app = await startApp();
    User = require('../src/models/User');
    await seedBasics();
  });
  after(() => app.stop());

  const newUser = (suffix, extra = {}) => ({
    name: 'Tester', email: `tester-${suffix}@example.com`, password: 'Abcdef12', acceptTerms: true, ...extra,
  });

  describe('registration', () => {
    it('requires accepting the Terms & Privacy Policy', async () => {
      const c = createClient(app.baseUrl);
      const missing = await c.post('/auth/register', newUser('a', { acceptTerms: undefined }));
      const falsy = await c.post('/auth/register', newUser('a', { acceptTerms: false }));
      assert.equal(missing.status, 422);
      assert.equal(falsy.status, 422);
      assert.equal(await User.countDocuments({ email: 'tester-a@example.com' }), 0);
    });

    it('rejects weak passwords and bad emails', async () => {
      const c = createClient(app.baseUrl);
      assert.equal((await c.post('/auth/register', newUser('b', { password: 'short1A' }))).status, 422);
      assert.equal((await c.post('/auth/register', newUser('b', { password: 'alllowercase1' }))).status, 422);
      assert.equal((await c.post('/auth/register', newUser('b', { email: 'not-an-email' }))).status, 422);
    });

    it('creates the account, logs in via cookie and never returns secrets', async () => {
      const c = createClient(app.baseUrl);
      const res = await c.post('/auth/register', newUser('c'));
      assert.equal(res.status, 201);
      assert.ok(c.jar.has('token'), 'login cookie should be set');
      assert.equal(res.body.data.token, undefined, 'JWT must not be in the response body');
      assert.equal(res.body.data.user.password, undefined);
      assert.equal(res.body.data.user.passwordResetToken, undefined);
      assert.equal(res.body.data.user.role, 'customer');

      const saved = await User.findOne({ email: 'tester-c@example.com' }).select('+password');
      assert.ok(saved.termsAcceptedAt, 'acceptance time should be stored');
      assert.notEqual(saved.password, 'Abcdef12', 'password must be hashed');
    });

    it('rejects a duplicate email', async () => {
      const c = createClient(app.baseUrl);
      await c.post('/auth/register', newUser('d'));
      const again = await createClient(app.baseUrl).post('/auth/register', newUser('d'));
      assert.equal(again.status, 409);
    });

    it('cannot self-assign the admin role', async () => {
      const c = createClient(app.baseUrl);
      const res = await c.post('/auth/register', newUser('e', { role: 'admin' }));
      assert.equal(res.status, 201);
      assert.equal(res.body.data.user.role, 'customer');
    });
  });

  describe('login / logout / me', () => {
    it('logs in with the right password and gives the same error for wrong password and unknown email', async () => {
      const ok = await createClient(app.baseUrl).post('/auth/login', { email: 'customer@test.example', password: 'Customer1234' });
      assert.equal(ok.status, 200);
      assert.equal(ok.body.data.token, undefined);

      const wrong = await createClient(app.baseUrl).post('/auth/login', { email: 'customer@test.example', password: 'Wrong1234' });
      const unknown = await createClient(app.baseUrl).post('/auth/login', { email: 'nobody@test.example', password: 'Wrong1234' });
      assert.equal(wrong.status, 401);
      assert.equal(unknown.status, 401);
      assert.equal(wrong.body.error.message, unknown.body.error.message, 'must not reveal which emails exist');
    });

    it('blocks NoSQL operator injection in the login body', async () => {
      const c = createClient(app.baseUrl);
      const res = await c.post('/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
      assert.ok([400, 422].includes(res.status), `expected a validation error, got ${res.status}`);
      assert.equal(c.jar.has('token'), false);
    });

    it('/me needs a login, and logout ends the session', async () => {
      const c = createClient(app.baseUrl);
      assert.equal((await c.get('/auth/me')).status, 401);

      await login(c, 'customer@test.example', 'Customer1234');
      const me = await c.get('/auth/me');
      assert.equal(me.status, 200);
      assert.equal(me.body.data.user.email, 'customer@test.example');
      assert.equal(me.body.data.user.password, undefined);
      assert.equal(me.body.data.user.passwordChangedAt, undefined);

      assert.equal((await c.post('/auth/logout')).status, 200);
      assert.equal((await c.get('/auth/me')).status, 401);
    });

    it('rejects a tampered or garbage token', async () => {
      const c = createClient(app.baseUrl);
      const res = await c.get('/auth/me', { authorization: 'Bearer not.a.token' });
      assert.equal(res.status, 401);
    });
  });

  describe('password change and reset invalidate old sessions', () => {
    it('changing the password logs out other devices but not the current one', async () => {
      const email = 'sessions@example.com';
      await createClient(app.baseUrl).post('/auth/register', newUser('s', { email }));

      const phone = createClient(app.baseUrl);
      const laptop = createClient(app.baseUrl);
      await login(phone, email, 'Abcdef12');
      await login(laptop, email, 'Abcdef12');
      assert.equal((await phone.get('/auth/me')).status, 200);
      assert.equal((await laptop.get('/auth/me')).status, 200);

      await sleep(2100); // tokens are second-resolution
      const change = await laptop.put('/users/password', { currentPassword: 'Abcdef12', newPassword: 'Newpass34' });
      assert.equal(change.status, 200);

      assert.equal((await phone.get('/auth/me')).status, 401, 'other device must be logged out');
      assert.equal((await laptop.get('/auth/me')).status, 200, 'current device stays logged in');

      const fresh = createClient(app.baseUrl);
      assert.equal((await fresh.post('/auth/login', { email, password: 'Abcdef12' })).status, 401);
      assert.equal((await fresh.post('/auth/login', { email, password: 'Newpass34' })).status, 200);
    });

    it('password change needs the correct current password and a strong new one', async () => {
      const c = createClient(app.baseUrl);
      await login(c, 'customer@test.example', 'Customer1234');
      assert.equal((await c.put('/users/password', { currentPassword: 'Nope1234', newPassword: 'Newpass34' })).status, 401);
      assert.equal((await c.put('/users/password', { currentPassword: 'Customer1234', newPassword: 'weak' })).status, 422);
    });

    it('forgot-password answers the same for unknown and known emails', async () => {
      const known = await createClient(app.baseUrl).post('/auth/forgot-password', { email: 'customer@test.example' });
      const unknown = await createClient(app.baseUrl).post('/auth/forgot-password', { email: 'ghost@test.example' });
      assert.equal(known.status, 200);
      assert.equal(unknown.status, 200);
      assert.equal(known.body.message, unknown.body.message);
    });

    it('a reset token works once, sets a new password and logs out old sessions', async () => {
      const email = 'reset@example.com';
      await createClient(app.baseUrl).post('/auth/register', newUser('r', { email }));
      const old = createClient(app.baseUrl);
      await login(old, email, 'Abcdef12');

      const user = await User.findOne({ email });
      const token = user.createPasswordResetToken();
      await user.save({ validateBeforeSave: false });

      await sleep(2100);
      assert.equal((await createClient(app.baseUrl).post('/auth/reset-password/not-a-real-token', { password: 'Reset5678' })).status, 400);

      const after = createClient(app.baseUrl);
      const res = await after.post(`/auth/reset-password/${token}`, { password: 'Reset5678' });
      assert.equal(res.status, 200);
      assert.equal((await after.get('/auth/me')).status, 200, 'reset logs the user in');
      assert.equal((await old.get('/auth/me')).status, 401, 'earlier sessions are invalid');

      const reuse = await createClient(app.baseUrl).post(`/auth/reset-password/${token}`, { password: 'Another123' });
      assert.equal(reuse.status, 400, 'token must be single-use');
    });
  });

  describe('brute-force protection', () => {
    it('locks an account after repeated wrong passwords, without affecting other accounts', async () => {
      const email = 'lockout-target@example.com';
      const statuses = [];
      for (let i = 0; i < 22; i++) {
        statuses.push((await createClient(app.baseUrl).post('/auth/login', { email, password: `Wrong${i}x` })).status);
      }
      assert.ok(statuses.includes(401), 'early attempts are normal failures');
      assert.equal(statuses.at(-1), 429, 'later attempts are rate-limited');

      // Same account written with Gmail-style variations is the same account for the limiter
      const other = await createClient(app.baseUrl).post('/auth/login', { email: 'someone-else@example.com', password: 'Wrong1234' });
      assert.equal(other.status, 401, 'a different account is not locked');
    });
  });
});
