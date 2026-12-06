const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('products', () => {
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

  const PRICE_FIELDS = ['price', 'salePrice', 'isOnSale'];
  const leaksPrice = (product) => PRICE_FIELDS.filter((f) => f in product);

  describe('public catalogue never shows prices', () => {
    it('hides prices in the product list', async () => {
      const res = await guest.get('/products');
      assert.equal(res.status, 200);
      assert.ok(res.body.products.length > 0);
      for (const p of res.body.products) assert.deepEqual(leaksPrice(p), [], `${p.name} leaks ${leaksPrice(p)}`);
      assert.ok(res.body.pagination.total >= 3);
    });

    it('hides prices on a product page, featured and related products', async () => {
      assert.deepEqual(leaksPrice((await guest.get('/products/test-cola')).body.data.product), []);
      assert.equal((await guest.get('/products/featured')).status, 200);
      const related = await guest.get(`/products/${data.cola._id}/related`);
      assert.equal(related.status, 200);
      for (const p of related.body.data.products) assert.deepEqual(leaksPrice(p), []);
    });

    it('serves the home page selection in one request, without prices', async () => {
      const Product = require('../src/models/Product');
      await Product.updateOne({ _id: data.cola._id }, { images: [{ url: 'https://example.com/cola.png' }] });
      await Product.updateOne({ _id: data.lemon._id }, { isFeatured: true });
      try {
        const res = await guest.get('/products/home-selection');
        assert.equal(res.status, 200);
        const names = res.body.data.products.map((p) => p.name);
        assert.ok(names.length > 0 && names.length <= 8);
        assert.ok(!names.includes('Hidden Product'), 'inactive products never appear');
        assert.equal(names[0], 'Test Cola', 'a product with a photo comes before a featured one without');
        for (const p of res.body.data.products) assert.deepEqual(leaksPrice(p), [], `${p.name} leaks ${leaksPrice(p)}`);

        const two = await guest.get('/products/home-selection?limit=2');
        assert.equal(two.body.data.products.length, 2);
      } finally {
        // put the shared test data back, so the tests that run after this one see what they expect
        await Product.updateOne({ _id: data.cola._id }, { images: [] });
        await Product.updateOne({ _id: data.lemon._id }, { isFeatured: false });
      }
    });

    it('cannot get prices back by asking for them', async () => {
      const res = await guest.get('/products?fields=name,price,salePrice');
      assert.equal(res.status, 200);
      for (const p of res.body.products) assert.deepEqual(leaksPrice(p), []);
    });

    it('cannot filter or sort by price', async () => {
      const all = (await guest.get('/products')).body.pagination.total;
      const filtered = (await guest.get('/products?price[gte]=1000')).body.pagination.total;
      assert.equal(filtered, all, 'price filter must be ignored');
      assert.equal((await guest.get('/products?sort=-price')).status, 200);
    });
  });

  describe('public catalogue only shows active products', () => {
    it('excludes inactive products from list and detail pages', async () => {
      const names = (await guest.get('/products?limit=50')).body.products.map((p) => p.name);
      assert.ok(!names.includes('Hidden Product'));
      assert.equal((await guest.get('/products/hidden-product')).status, 404);
    });

    it('cannot override isActive from the query string', async () => {
      for (const q of ['isActive=false', 'isActive[$ne]=true', 'isActive[ne]=true']) {
        const names = (await guest.get(`/products?limit=50&${q}`)).body.products.map((p) => p.name);
        assert.ok(!names.includes('Hidden Product'), `"${q}" exposed an inactive product`);
      }
    });
  });

  describe('query handling', () => {
    it('supports partial field selection (regression: primaryImage crash)', async () => {
      const res = await guest.get('/products?fields=name&limit=2');
      assert.equal(res.status, 200);
      assert.ok(res.body.products[0].name);
    });

    it('searches by text and treats regex characters literally', async () => {
      const cola = await guest.get('/products?search=cola');
      assert.ok(cola.body.products.some((p) => p.name === 'Test Cola'));
      const evil = await guest.get('/products?search=.*');
      assert.equal(evil.status, 200);
      assert.equal(evil.body.products.length, 0, '".*" must not match everything');
      assert.equal((await guest.get('/products?search=(((')).status, 200);
    });

    it('clamps page size and survives junk values', async () => {
      assert.ok((await guest.get('/products?limit=100000')).body.pagination.limit <= 50);
      assert.equal((await guest.get('/products?limit=-5&page=abc')).status, 200);
      assert.equal((await guest.get('/products?category[$gt]=')).status, 200);
    });

    it('returns 404 for unknown products and an error for a malformed id', async () => {
      assert.equal((await guest.get('/products/does-not-exist')).status, 404);
      assert.equal((await guest.get('/products/not-an-id/related')).status, 400);
    });
  });

  describe('admin product management', () => {
    it('protects admin endpoints', async () => {
      assert.equal((await guest.get('/products/admin/all')).status, 401);
      assert.equal((await customer.get('/products/admin/all')).status, 403);
      assert.equal((await customer.post('/products', { name: 'x', category: String(data.category._id) })).status, 403);
      assert.equal((await customer.delete(`/products/${data.lemon._id}`)).status, 403);
    });

    it('shows internal prices and inactive products to admins', async () => {
      const list = await admin.get('/products/admin/all?limit=50');
      assert.equal(list.status, 200);
      const cola = list.body.products.find((p) => p.name === 'Test Cola');
      assert.equal(cola.price, 18);
      assert.ok(list.body.products.some((p) => p.name === 'Hidden Product'));

      const one = await admin.get(`/products/admin/${data.cola._id}`);
      assert.equal(one.status, 200);
      assert.equal(one.body.data.product.price, 18);
    });

    it('creates a product without a price and generates the slug itself', async () => {
      const res = await admin.post('/products', {
        name: 'Brand New Item', category: String(data.category._id), stock: 12, minOrderCartons: 2,
        slug: 'attacker-slug', averageRating: 5, reviewCount: 999,
      });
      assert.equal(res.status, 201);
      const p = res.body.data.product;
      assert.equal(p.slug, 'brand-new-item');
      assert.equal(p.averageRating, 0, 'rating cannot be set by the client');
      assert.equal(p.reviewCount, 0);
      assert.equal(p.price, undefined);
      assert.equal((await guest.get('/products/brand-new-item')).status, 200);
    });

    it('validates input', async () => {
      assert.equal((await admin.post('/products', { category: String(data.category._id) })).status, 422); // no name
      assert.equal((await admin.post('/products', { name: 'x', category: 'nope' })).status, 422);
      assert.equal((await admin.post('/products', { name: 'x', category: String(data.category._id), stock: -1 })).status, 422);
      assert.equal((await admin.post('/products', { name: 'x', category: String(data.category._id), minOrderCartons: 0 })).status, 422);
    });

    it('keeps "in stock" in sync when stock is edited', async () => {
      const id = data.lemon._id;
      const zero = await admin.put(`/products/${id}`, { stock: 0 });
      assert.equal(zero.status, 200);
      assert.equal(zero.body.data.product.isInStock, false);
      const back = await admin.put(`/products/${id}`, { stock: 8 });
      assert.equal(back.body.data.product.isInStock, true);
    });

    it('ignores protected fields on update', async () => {
      const res = await admin.put(`/products/${data.cola._id}`, { slug: 'hacked', averageRating: 5, images: [{ url: 'http://evil' }] });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.product.slug, 'test-cola');
      assert.equal(res.body.data.product.averageRating, 0);
      assert.equal(res.body.data.product.images.length, 0);
    });

    it('deletes a product', async () => {
      const created = (await admin.post('/products', { name: 'Delete Me', category: String(data.category._id) })).body.data.product;
      assert.equal((await admin.delete(`/products/${created._id}`)).status, 200);
      assert.equal((await admin.delete(`/products/${created._id}`)).status, 404);
    });
  });
});
