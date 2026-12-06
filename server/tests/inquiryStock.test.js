const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('delivery and stock', () => {
  let app;
  let data;
  let Product;
  let Inquiry;
  let guest;
  let admin;
  let customer;

  before(async () => {
    app = await startApp();
    Product = require('../src/models/Product');
    Inquiry = require('../src/models/Inquiry');
    data = await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    customer = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(customer, 'customer@test.example', 'Customer1234');
  });
  after(() => app.stop());

  const buyer = { name: 'Buyer', phone: '15550001111' };
  const inquire = async (items) => {
    const res = await guest.post('/inquiries', { items: items.map(([p, cartons]) => ({ product: String(p._id), cartons })), buyer });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.data.inquiry;
  };
  const stockOf = async (product) => (await Product.findById(product._id)).stock;
  const setStatus = (inq, status, extra = {}) => admin.put(`/inquiries/${inq._id}`, { status, ...extra });

  it('only moves stock when delivery is confirmed', async () => {
    const before = await stockOf(data.cola);
    const inq = await inquire([[data.cola, 5]]);

    assert.equal((await setStatus(inq, 'won')).status, 200);
    assert.equal((await setStatus(inq, 'ready_for_delivery')).status, 200);
    assert.equal(await stockOf(data.cola), before, 'won / ready for delivery do not touch stock');

    const refused = await setStatus(inq, 'delivered');
    assert.equal(refused.status, 409);
    assert.equal(refused.body.error.code, 'STOCK_CONFIRMATION_REQUIRED');
    assert.equal(await stockOf(data.cola), before, 'no confirmation, no change');

    const ok = await setStatus(inq, 'delivered', { confirmStock: true });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.inquiry.status, 'delivered');
    assert.equal(await stockOf(data.cola), before - 5);
  });

  it('shows what will change before the admin confirms', async () => {
    const inq = await inquire([[data.cola, 5]]);
    const now = await stockOf(data.cola);
    const res = await admin.get(`/inquiries/${inq._id}/stock-preview?status=delivered`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.action, 'take');
    assert.deepEqual(
      res.body.data.lines.map((l) => [l.name, l.stockBefore, l.take, l.stockAfter]),
      [['Test Cola', now, 5, now - 5]]
    );
    assert.equal((await admin.get(`/inquiries/${inq._id}/stock-preview?status=nonsense`)).status, 400);
    assert.equal(await stockOf(data.cola), now, 'a preview never changes anything');
  });

  it('never takes the same cartons twice, and gives back exactly what was taken', async () => {
    const start = await stockOf(data.cola);
    const inq = await inquire([[data.cola, 7]]);

    await setStatus(inq, 'delivered', { confirmStock: true });
    assert.equal(await stockOf(data.cola), start - 7);

    // saving "delivered" again changes nothing
    assert.equal((await setStatus(inq, 'delivered', { confirmStock: true })).status, 200);
    assert.equal(await stockOf(data.cola), start - 7);

    // moving back needs a confirmation too
    assert.equal((await setStatus(inq, 'won')).status, 409);
    assert.equal(await stockOf(data.cola), start - 7);

    const back = await setStatus(inq, 'won', { confirmStock: true });
    assert.equal(back.status, 200);
    assert.equal(back.body.data.inquiry.status, 'won');
    assert.equal(await stockOf(data.cola), start);

    // flipping back and forth again still counts once
    await setStatus(inq, 'delivered', { confirmStock: true });
    await setStatus(inq, 'lost', { confirmStock: true });
    assert.equal(await stockOf(data.cola), start);
  });

  it('never goes below zero and returns only what was really taken', async () => {
    await Product.updateOne({ _id: data.lemon._id }, { stock: 10, isInStock: true });
    const inq = await inquire([[data.lemon, 8]]);
    await Product.updateOne({ _id: data.lemon._id }, { stock: 3 });

    const preview = await admin.get(`/inquiries/${inq._id}/stock-preview?status=delivered`);
    assert.equal(preview.body.data.lines[0].take, 3);
    assert.equal(preview.body.data.lines[0].short, 5);

    await setStatus(inq, 'delivered', { confirmStock: true });
    const after = await Product.findById(data.lemon._id);
    assert.equal(after.stock, 0);
    assert.equal(after.isInStock, false, 'zero stock marks the product out of stock');

    await setStatus(inq, 'won', { confirmStock: true });
    const restored = await Product.findById(data.lemon._id);
    assert.equal(restored.stock, 3, 'only the 3 that were taken come back, not the full 8');
    assert.equal(restored.isInStock, true);
  });

  it('leaves pre-order products alone', async () => {
    const before = await stockOf(data.preorder);
    const inq = await inquire([[data.preorder, 2]]);
    assert.equal((await setStatus(inq, 'delivered', { confirmStock: true })).status, 200);
    assert.equal(await stockOf(data.preorder), before);
  });

  it('deleting a delivered inquiry does not touch the stock', async () => {
    const inq = await inquire([[data.cola, 5]]);
    await setStatus(inq, 'delivered', { confirmStock: true });
    const afterDelivery = await stockOf(data.cola);
    assert.equal((await admin.delete(`/inquiries/${inq._id}`)).status, 200);
    assert.equal(await stockOf(data.cola), afterDelivery);
  });

  it('keeps the exact amounts taken on the inquiry', async () => {
    const inq = await inquire([[data.cola, 5]]);
    await setStatus(inq, 'delivered', { confirmStock: true });
    const saved = await Inquiry.findById(inq._id);
    assert.ok(saved.stockTakenAt);
    assert.equal(saved.stockTaken[0].cartons, 5);
    await setStatus(inq, 'won', { confirmStock: true });
    const cleared = await Inquiry.findById(inq._id);
    assert.equal(cleared.stockTakenAt, undefined);
  });

  it('is admin-only', async () => {
    const inq = await inquire([[data.cola, 5]]);
    assert.equal((await guest.get(`/inquiries/${inq._id}/stock-preview?status=delivered`)).status, 401);
    assert.equal((await customer.get(`/inquiries/${inq._id}/stock-preview?status=delivered`)).status, 403);
    assert.equal((await customer.put(`/inquiries/${inq._id}`, { status: 'delivered', confirmStock: true })).status, 403);
  });
});
