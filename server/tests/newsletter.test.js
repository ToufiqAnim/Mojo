const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('newsletter consent and unsubscribe', () => {
  let app;
  let Subscriber;
  let guest;
  let admin;

  before(async () => {
    process.env.NEWSLETTER_SIGNUP_ENABLED = 'true';
    app = await startApp();
    Subscriber = require('../src/models/NewsletterSubscriber');
    await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
  });
  after(() => app.stop());

  it('refuses signups while the newsletter is switched off', async () => {
    delete process.env.NEWSLETTER_SIGNUP_ENABLED;
    const res = await guest.post('/newsletter/subscribe', { email: 'off@example.com', consent: true });
    assert.equal(res.status, 404);
    assert.equal(await Subscriber.countDocuments({ email: 'off@example.com' }), 0);
    process.env.NEWSLETTER_SIGNUP_ENABLED = 'true';
  });

  const tokenOf = async (email) => (await Subscriber.findOne({ email }).select('+unsubscribeToken')).unsubscribeToken;

  it('needs a valid email and an explicit consent', async () => {
    assert.equal((await guest.post('/newsletter/subscribe', { email: 'a@example.com' })).status, 422);
    assert.equal((await guest.post('/newsletter/subscribe', { email: 'a@example.com', consent: false })).status, 422);
    assert.equal((await guest.post('/newsletter/subscribe', { email: 'a@example.com', consent: 'no' })).status, 422);
    assert.equal((await guest.post('/newsletter/subscribe', { email: 'not-an-email', consent: true })).status, 422);
    assert.equal(await Subscriber.countDocuments({ email: 'a@example.com' }), 0);
  });

  it('records consent and creates an unsubscribe token', async () => {
    const res = await guest.post('/newsletter/subscribe', { email: 'b@example.com', consent: true });
    assert.equal(res.status, 201);
    const sub = await Subscriber.findOne({ email: 'b@example.com' }).select('+unsubscribeToken');
    assert.ok(sub.consentAt, 'consent time must be stored');
    assert.equal(sub.isActive, true);
    assert.match(sub.unsubscribeToken, /^[a-f0-9]{48}$/);
  });

  it('treats a repeat signup as already subscribed', async () => {
    await guest.post('/newsletter/subscribe', { email: 'c@example.com', consent: true });
    const again = await guest.post('/newsletter/subscribe', { email: 'c@example.com', consent: true });
    assert.equal(again.status, 200);
    assert.equal(await Subscriber.countDocuments({ email: 'c@example.com' }), 1);
  });

  it('rejects invalid, empty and injected unsubscribe tokens', async () => {
    for (const token of [undefined, '', 'abc', 'g'.repeat(48), { $ne: '' }, ['x'], 12345]) {
      const res = await guest.post('/newsletter/unsubscribe', { token });
      assert.equal(res.status, 400, `token ${JSON.stringify(token)} should be rejected`);
    }
    // nobody got unsubscribed by those attempts
    assert.equal(await Subscriber.countDocuments({ isActive: false }), 0);
  });

  it('unsubscribes with the right token, only that person, and is repeatable', async () => {
    await guest.post('/newsletter/subscribe', { email: 'd@example.com', consent: true });
    await guest.post('/newsletter/subscribe', { email: 'e@example.com', consent: true });
    const token = await tokenOf('d@example.com');

    const res = await guest.post('/newsletter/unsubscribe', { token });
    assert.equal(res.status, 200);
    const d = await Subscriber.findOne({ email: 'd@example.com' });
    assert.equal(d.isActive, false);
    assert.ok(d.unsubscribedAt);
    assert.equal((await Subscriber.findOne({ email: 'e@example.com' })).isActive, true, 'others stay subscribed');

    assert.equal((await guest.post('/newsletter/unsubscribe', { token })).status, 200, 'second click is harmless');
  });

  it('lets someone re-subscribe after unsubscribing', async () => {
    await guest.post('/newsletter/subscribe', { email: 'f@example.com', consent: true });
    await guest.post('/newsletter/unsubscribe', { token: await tokenOf('f@example.com') });
    const again = await guest.post('/newsletter/subscribe', { email: 'f@example.com', consent: true });
    assert.equal(again.status, 200);
    const f = await Subscriber.findOne({ email: 'f@example.com' });
    assert.equal(f.isActive, true);
    assert.equal(f.unsubscribedAt, undefined);
  });

  it('keeps the subscriber list private and never leaks tokens', async () => {
    assert.equal((await guest.get('/newsletter/subscribers')).status, 401);
    const list = await admin.get('/newsletter/subscribers');
    assert.equal(list.status, 200);
    assert.ok(list.body.data.subscribers.length >= 3);
    for (const s of list.body.data.subscribers) assert.equal(s.unsubscribeToken, undefined);
  });
});
