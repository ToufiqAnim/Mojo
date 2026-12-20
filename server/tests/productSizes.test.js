const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('products with sizes', () => {
  let app;
  let data;
  let Product;
  let guest;
  let admin;
  let frutika; // created through the admin API
  let small;
  let big;

  const buyer = { name: 'Buyer', phone: '15550001111' };
  const inquire = (items) => guest.post('/inquiries', { items, buyer });

  before(async () => {
    app = await startApp();
    Product = require('../src/models/Product');
    data = await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');

    const res = await admin.post('/products', {
      name: 'Frutika Mango Fruit Drink',
      category: String(data.category._id),
      variants: [
        { label: '250ml', sku: 'frut-250', hsCode: '2009.89.00', packSize: '24 x 250ml', minOrderCartons: 5, stock: 50 },
        { label: '1000ml', sku: 'FRUT-1000', hsCode: '2009.89.00', packSize: '12 x 1L', minOrderCartons: 2, stock: 20 },
      ],
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    frutika = res.body.data.product;
    [small, big] = frutika.variants;
  });
  after(() => app.stop());

  it('saves the sizes, upper-cases their SKUs and totals the stock', () => {
    assert.deepEqual(frutika.variants.map((v) => [v.label, v.sku, v.stock]), [['250ml', 'FRUT-250', 50], ['1000ml', 'FRUT-1000', 20]]);
    assert.equal(frutika.stock, 70);
    assert.equal(frutika.isInStock, true);
  });

  it('shows the product once, with its sizes, and finds it by size or SKU', async () => {
    const list = (await guest.get('/products')).body.products.filter((p) => p.name.startsWith('Frutika'));
    assert.equal(list.length, 1);
    assert.deepEqual(list[0].variants.map((v) => v.label), ['250ml', '1000ml']);
    assert.equal((await guest.get('/products?search=1000ml')).body.products.length, 1);
    assert.equal((await admin.get('/products/admin/all?search=frut-1000')).body.products.length, 1);
  });

  it('gives the SKU and HS code to admins only, never to buyers', async () => {
    const skuFields = (p) => [p.sku, p.hsCode, ...(p.variants || []).flatMap((v) => [v.sku, v.hsCode])].filter((x) => x !== undefined);

    const buyerPage = (await guest.get(`/products/${frutika.slug}`)).body.data.product;
    assert.deepEqual(skuFields(buyerPage), [], 'product page');
    assert.deepEqual(buyerPage.variants.map((v) => v.label), ['250ml', '1000ml'], 'sizes themselves are still shown');

    for (const url of ['/products', '/products/featured', '/products/home-selection', `/products/${data.cola._id}/related`, '/products?fields=sku,name']) {
      const body = (await guest.get(url)).body;
      const list = body.products || body.data.products;
      assert.ok(list.every((p) => skuFields(p).length === 0), `${url} must not contain SKU or HS code`);
    }

    const adminPage = (await admin.get(`/products/${frutika.slug}`)).body.data.product;
    assert.deepEqual(adminPage.variants.map((v) => [v.sku, v.hsCode]), [['FRUT-250', '2009.89.00'], ['FRUT-1000', '2009.89.00']]);
    const cola = (await admin.get('/products/test-cola')).body.data.product;
    assert.equal(cola.sku, 'T-COLA');
    assert.equal((await guest.get('/products/test-cola')).body.data.product.sku, undefined);
  });

  it('hides a switched-off size from buyers and leaves it out of the total', async () => {
    await admin.put(`/products/${frutika._id}`, { variants: frutika.variants.map((v) => ({ ...v, isActive: v._id !== big._id })) });
    const page = (await guest.get(`/products/${frutika.slug}`)).body.data.product;
    assert.deepEqual(page.variants.map((v) => v.label), ['250ml']);
    assert.equal(page.stock, 50);
    await admin.put(`/products/${frutika._id}`, { variants: frutika.variants });
  });

  it('refuses a size SKU that another product already uses, and two sizes with the same label', async () => {
    const dup = await admin.post('/products', { name: 'Other', category: String(data.category._id), variants: [{ label: 'x', sku: 'T-COLA' }] });
    assert.equal(dup.status, 400);
    assert.match(dup.body.error.message, /already used/);
    const twice = await admin.post('/products', { name: 'Twice', category: String(data.category._id), variants: [{ label: 'x' }, { label: 'X' }] });
    assert.equal(twice.status, 400);
  });

  it('needs a size for a product that has sizes, and checks stock and minimum per size', async () => {
    assert.equal((await inquire([{ product: frutika._id, cartons: 5 }])).status, 400);
    assert.equal((await inquire([{ product: frutika._id, variant: big._id, cartons: 21 }])).status, 400);
    assert.equal((await inquire([{ product: frutika._id, variant: small._id, cartons: 4 }])).status, 400);
    assert.equal((await inquire([{ product: data.cola._id, variant: small._id, cartons: 5 }])).status, 400);
  });

  it('saves one line per size with the size in its name, and takes stock from that size on delivery', async () => {
    const res = await inquire([
      { product: frutika._id, variant: small._id, cartons: 6 },
      { product: frutika._id, variant: big._id, cartons: 3 },
    ]);
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const inquiry = res.body.data.inquiry;
    assert.deepEqual(inquiry.items.map((i) => [i.name, i.sku, i.cartons]), [
      ['Frutika Mango Fruit Drink – 250ml', undefined, 6],
      ['Frutika Mango Fruit Drink – 1000ml', undefined, 3],
    ], 'buyers do not get SKUs back');
    const saved = await require('../src/models/Inquiry').findById(inquiry._id);
    assert.deepEqual(saved.items.map((i) => i.sku), ['FRUT-250', 'FRUT-1000'], 'the shop owner still has them');

    assert.equal((await admin.put(`/inquiries/${inquiry._id}`, { status: 'delivered' })).status, 409, 'needs confirmation');
    const done = await admin.put(`/inquiries/${inquiry._id}`, { status: 'delivered', confirmStock: true });
    assert.equal(done.status, 200, JSON.stringify(done.body));
    let p = await Product.findById(frutika._id);
    assert.deepEqual(p.variants.map((v) => v.stock), [44, 17]);
    assert.equal(p.stock, 61, 'the product total follows the sizes');

    await admin.put(`/inquiries/${inquiry._id}`, { status: 'contacted', confirmStock: true });
    p = await Product.findById(frutika._id);
    assert.deepEqual(p.variants.map((v) => v.stock), [50, 20], 'un-delivering gives the stock back to the same sizes');
    assert.equal(p.stock, 70);
  });
});
