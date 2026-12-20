const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('deleting a product photo', () => {
  let app;
  let data;
  let Product;
  let guest;
  let admin;
  let customer;
  let product;

  // No publicId on purpose: the tests must never call Cloudinary
  const photo = (name, isPrimary = false) => ({ url: `https://example.com/${name}.png`, alt: name, isPrimary });

  before(async () => {
    app = await startApp();
    Product = require('../src/models/Product');
    data = await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    customer = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(customer, 'customer@test.example', 'Customer1234');
    product = await Product.findById(data.lemon._id);
    product.images.push(photo('one', true), photo('two'), photo('three'));
    await product.save();
    product = await Product.findById(data.lemon._id);
  });
  after(() => app.stop());

  const urls = async () => (await Product.findById(data.lemon._id)).images.map((i) => i.alt);

  it('is for admins only', async () => {
    const id = product.images[1]._id;
    assert.equal((await guest.delete(`/products/${product._id}/images/${id}`)).status, 401);
    assert.equal((await customer.delete(`/products/${product._id}/images/${id}`)).status, 403);
    assert.deepEqual(await urls(), ['one', 'two', 'three']);
  });

  it('removes the photo from the product, so it stays gone', async () => {
    const res = await admin.delete(`/products/${product._id}/images/${product.images[1]._id}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(await urls(), ['one', 'three']);
    const page = (await guest.get(`/products/${product.slug}`)).body.data.product;
    assert.deepEqual(page.images.map((i) => i.alt), ['one', 'three']);
  });

  it('makes the next photo the main one when the main photo is deleted', async () => {
    const current = await Product.findById(data.lemon._id);
    const main = current.images.find((i) => i.isPrimary);
    assert.equal((await admin.delete(`/products/${product._id}/images/${main._id}`)).status, 200);
    const after = await Product.findById(data.lemon._id);
    assert.deepEqual(after.images.map((i) => [i.alt, i.isPrimary]), [['three', true]]);
  });

  it('can delete the last photo, and answers 404 for a photo or product that does not exist', async () => {
    const last = (await Product.findById(data.lemon._id)).images[0];
    assert.equal((await admin.delete(`/products/${product._id}/images/${last._id}`)).status, 200);
    assert.deepEqual(await urls(), []);
    assert.equal((await admin.delete(`/products/${product._id}/images/${last._id}`)).status, 404);
    assert.equal((await admin.delete(`/products/64b000000000000000000000/images/${last._id}`)).status, 404);
    assert.equal((await admin.delete(`/products/${product._id}/images/not-an-id`)).status, 422);
  });
});
