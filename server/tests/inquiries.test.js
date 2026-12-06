const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('inquiries', () => {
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

  const buyer = { name: 'Buyer One', company: 'Buyer Co', phone: '15550001111', city: 'Toronto' };
  const send = (client, items, extra = {}) => client.post('/inquiries', { items, buyer, ...extra });
  const line = (product, cartons) => ({ product: String(product._id), cartons });

  describe('creating an inquiry', () => {
    it('lets a guest send an inquiry and returns a reference number', async () => {
      const res = await send(guest, [line(data.cola, 10)], { notes: 'Need quote' });
      assert.equal(res.status, 201);
      const inq = res.body.data.inquiry;
      assert.match(inq.reference, /^INQ-\d{4}-\d{4}$/);
      assert.equal(inq.status, 'new');
      assert.equal(inq.items[0].name, 'Test Cola', 'names come from the database, not the request');
      assert.equal(inq.items[0].cartons, 10);
      assert.equal(inq.buyer.name, 'Buyer One');
      assert.equal(inq.user, undefined, 'guest inquiries have no user');
      assert.ok(res.headers.get('ratelimit-limit'), 'the public endpoint must be rate-limited');
    });

    it('links the inquiry to a logged-in customer', async () => {
      const res = await send(customer, [line(data.lemon, 2)]);
      assert.equal(res.status, 201);
      assert.equal(String(res.body.data.inquiry.user), String(data.customer._id));
    });

    it('gives each inquiry a unique reference', async () => {
      const refs = [];
      for (let i = 0; i < 3; i++) refs.push((await send(guest, [line(data.lemon, 1)])).body.data.inquiry.reference);
      assert.equal(new Set(refs).size, 3);
    });

    it('merges duplicate product lines', async () => {
      const res = await send(guest, [line(data.cola, 6), line(data.cola, 7)]);
      assert.equal(res.status, 201);
      assert.equal(res.body.data.inquiry.items.length, 1);
      assert.equal(res.body.data.inquiry.items[0].cartons, 13);
    });

    it('requires a usable phone number, because the conversation continues on WhatsApp', async () => {
      const post = (phone) => guest.post('/inquiries', { items: [line(data.lemon, 1)], buyer: { name: 'No Phone', ...(phone === undefined ? {} : { phone }) } });
      assert.equal((await post(undefined)).status, 400);
      assert.equal((await post('')).status, 400);
      assert.equal((await post('n/a')).status, 400);
      assert.equal((await post('call me on 416 555 0100')).status, 400, 'letters are not a phone number');
      assert.equal((await post('12345')).status, 400);
      assert.equal((await post('1'.repeat(16))).status, 400);
      assert.equal((await post('+1 (416) 555-0100')).status, 201);
    });

    it('requires a name', async () => {
      const res = await guest.post('/inquiries', { items: [line(data.lemon, 1)], buyer: { phone: '+1 416 555 0100' } });
      assert.equal(res.status, 422);
    });
  });

  describe('validation', () => {
    it('rejects empty, malformed and absurd item lists', async () => {
      assert.equal((await send(guest, [])).status, 400);
      assert.equal((await guest.post('/inquiries', { buyer })).status, 400);
      assert.equal((await send(guest, 'nope')).status, 400);
      assert.equal((await send(guest, Array.from({ length: 51 }, () => line(data.lemon, 1)))).status, 400);
    });

    it('rejects bad quantities', async () => {
      for (const cartons of [0, -3, 1.5, 'abc', null, 100001]) {
        const res = await send(guest, [{ product: String(data.lemon._id), cartons }]);
        assert.equal(res.status, 400, `cartons=${JSON.stringify(cartons)} should be rejected`);
      }
    });

    it('rejects unknown, malformed and inactive products', async () => {
      assert.equal((await send(guest, [{ product: '64b000000000000000000000', cartons: 1 }])).status, 400);
      assert.equal((await send(guest, [{ product: 'not-an-id', cartons: 1 }])).status, 400);
      assert.equal((await send(guest, [{ product: { $ne: null }, cartons: 1 }])).status, 400);
      const inactive = await send(guest, [line(data.hidden, 1)]);
      assert.equal(inactive.status, 400);
    });
  });

  describe('stock and minimum order rules', () => {
    it('enforces the minimum cartons of a product', async () => {
      const res = await send(guest, [line(data.cola, 4)]); // minimum is 5
      assert.equal(res.status, 400);
      assert.match(res.body.error.message, /minimum/i);
      assert.equal((await send(guest, [line(data.cola, 5)])).status, 201);
    });

    it('does not allow more cartons than are in stock', async () => {
      assert.equal((await send(guest, [line(data.cola, 50)])).status, 201); // exactly the stock
      const res = await send(guest, [line(data.cola, 51)]);
      assert.equal(res.status, 400);
      assert.match(res.body.error.message, /50/);
      assert.equal((await send(guest, [line(data.lemon, 1000)])).status, 400);
    });

    it('counts merged duplicate lines against the stock', async () => {
      const res = await send(guest, [line(data.lemon, 6), line(data.lemon, 6)]); // 12 > 10
      assert.equal(res.status, 400);
    });

    it('does not reduce stock (stock is only a guide until the deal is agreed)', async () => {
      const Product = require('../src/models/Product');
      const before = (await Product.findById(data.lemon._id)).stock;
      await send(guest, [line(data.lemon, 3)]);
      assert.equal((await Product.findById(data.lemon._id)).stock, before);
    });

    it('allows pre-order products beyond stock', async () => {
      const res = await send(guest, [line(data.preorder, 500)]);
      assert.equal(res.status, 201);
    });
  });

  describe('admin management', () => {
    it('hides the inquiry list from the public and from customers', async () => {
      assert.equal((await guest.get('/inquiries')).status, 401);
      assert.equal((await customer.get('/inquiries')).status, 403);
      assert.equal((await guest.get('/inquiries/stats')).status, 401);
      assert.equal((await customer.get('/inquiries/stats')).status, 403);
      assert.equal((await customer.put('/inquiries/64b000000000000000000000', { status: 'won' })).status, 403);
      assert.equal((await customer.delete('/inquiries/64b000000000000000000000')).status, 403);
    });

    it('lets an admin list, search and filter inquiries with pagination', async () => {
      const all = await admin.get('/inquiries?limit=5');
      assert.equal(all.status, 200);
      assert.ok(all.body.data.inquiries.length > 0 && all.body.data.inquiries.length <= 5);
      assert.ok(all.body.pagination.total >= all.body.data.inquiries.length);

      const search = await admin.get('/inquiries?search=Buyer%20Co');
      assert.ok(search.body.data.inquiries.every((i) => i.buyer.company === 'Buyer Co'));

      const none = await admin.get('/inquiries?status=won');
      assert.equal(none.body.data.inquiries.length, 0);

      // regex characters in search must be treated as plain text, not crash
      assert.equal((await admin.get('/inquiries?search=.*(')).status, 200);
    });

    it('gives dashboard numbers', async () => {
      const res = await admin.get('/inquiries/stats');
      assert.equal(res.status, 200);
      const s = res.body.data.stats;
      assert.ok(s.total > 0);
      assert.ok(s.newCount > 0);
      assert.equal(s.last14Days.length, 14);
      assert.deepEqual(Object.keys(s.statusBreakdown).sort(), ['contacted', 'delivered', 'lost', 'negotiating', 'new', 'ready_for_delivery', 'won']);
      assert.ok(s.topProducts.length > 0 && s.topProducts[0].name);
      assert.ok(Array.isArray(s.lowStock));
    });

    it('updates status, rejects invalid values and deletes', async () => {
      const created = (await send(guest, [line(data.lemon, 1)])).body.data.inquiry;

      const ok = await admin.put(`/inquiries/${created._id}`, { status: 'negotiating', adminNotes: 'called them' });
      assert.equal(ok.status, 200);
      assert.equal(ok.body.data.inquiry.status, 'negotiating');
      assert.equal(ok.body.data.inquiry.adminNotes, 'called them');

      assert.equal((await admin.put(`/inquiries/${created._id}`, { status: 'banana' })).status, 400);
      assert.equal((await admin.put('/inquiries/64b000000000000000000000', { status: 'won' })).status, 404);

      assert.equal((await admin.delete(`/inquiries/${created._id}`)).status, 200);
      assert.equal((await admin.delete(`/inquiries/${created._id}`)).status, 404);
    });

    it('does not let an update change anything except status and notes', async () => {
      const created = (await send(guest, [line(data.lemon, 1)])).body.data.inquiry;
      const res = await admin.put(`/inquiries/${created._id}`, {
        status: 'contacted', reference: 'INQ-HACKED', 'buyer.name': 'Hacked', items: [],
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.inquiry.reference, created.reference);
      assert.equal(res.body.data.inquiry.buyer.name, 'Buyer One');
      assert.equal(res.body.data.inquiry.items.length, 1);
    });
  });
});
