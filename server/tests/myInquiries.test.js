const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('my inquiries (buyer view)', () => {
  let app;
  let data;
  let guest;
  let admin;
  let alice;
  let bob;

  before(async () => {
    app = await startApp();
    data = await seedBasics();
    const User = require('../src/models/User');
    await User.create({ name: 'Bob', email: 'bob@test.example', password: 'Bob123456' });

    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    alice = createClient(app.baseUrl); // the seeded customer
    bob = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(alice, 'customer@test.example', 'Customer1234');
    await login(bob, 'bob@test.example', 'Bob123456');
  });
  after(() => app.stop());

  const send = (client, productId, cartons, name = 'Buyer') =>
    client.post('/inquiries', { items: [{ product: String(productId), cartons }], buyer: { name, phone: '+1 416 555 0100' } });

  it('needs a login', async () => {
    assert.equal((await guest.get('/inquiries/mine')).status, 401);
  });

  it('is empty for someone who has not sent any inquiry', async () => {
    const res = await bob.get('/inquiries/mine');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.inquiries, []);
    assert.equal(res.body.pagination.total, 0);
  });

  it('shows only the logged-in buyer\'s own inquiries, newest first', async () => {
    const a1 = (await send(alice, data.lemon._id, 1)).body.data.inquiry;
    const a2 = (await send(alice, data.cola._id, 5)).body.data.inquiry;
    await send(bob, data.lemon._id, 2);
    await send(guest, data.lemon._id, 3, 'Guest Buyer');

    const mine = await alice.get('/inquiries/mine');
    assert.equal(mine.status, 200);
    assert.deepEqual(mine.body.data.inquiries.map((i) => i.reference), [a2.reference, a1.reference]);
    assert.equal(mine.body.pagination.total, 2);

    const bobs = await bob.get('/inquiries/mine');
    assert.equal(bobs.body.pagination.total, 1);
    assert.ok(bobs.body.data.inquiries.every((i) => !mine.body.data.inquiries.some((m) => m.reference === i.reference)));
  });

  it('never exposes internal admin notes or the user id', async () => {
    const created = (await send(alice, data.lemon._id, 1)).body.data.inquiry;
    assert.equal((await admin.put(`/inquiries/${created._id}`, { status: 'negotiating', adminNotes: 'SECRET: low margin, push for 20%' })).status, 200);

    const res = await alice.get('/inquiries/mine');
    const found = res.body.data.inquiries.find((i) => i.reference === created.reference);
    assert.equal(found.status, 'negotiating', 'status updates are visible to the buyer');
    assert.equal(found.adminNotes, undefined);
    assert.equal(found.user, undefined);
    assert.ok(!JSON.stringify(res.body).includes('SECRET'));
  });

  it('includes the products and cartons that were requested', async () => {
    const res = await alice.get('/inquiries/mine');
    const withCola = res.body.data.inquiries.find((i) => i.items.some((x) => x.name === 'Test Cola'));
    assert.equal(withCola.items[0].cartons, 5);
    assert.ok(withCola.createdAt);
  });

  it('paginates and clamps junk paging values', async () => {
    const page1 = await alice.get('/inquiries/mine?limit=1&page=1');
    const page2 = await alice.get('/inquiries/mine?limit=1&page=2');
    assert.equal(page1.body.data.inquiries.length, 1);
    assert.equal(page2.body.data.inquiries.length, 1);
    assert.notEqual(page1.body.data.inquiries[0].reference, page2.body.data.inquiries[0].reference);
    assert.ok(page1.body.pagination.pages >= 3);

    assert.equal((await alice.get('/inquiries/mine?limit=100000&page=-4')).body.pagination.limit, 50);
    assert.equal((await alice.get('/inquiries/mine?limit=abc&page=xyz')).status, 200);
  });

  it('is not the same as the admin list (admins still see everything there)', async () => {
    assert.equal((await alice.get('/inquiries')).status, 403);
    const all = await admin.get('/inquiries');
    assert.ok(all.body.pagination.total >= 5);
  });
});
