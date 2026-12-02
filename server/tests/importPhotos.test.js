const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { useTestDatabase, startApp, seedBasics } = require('./helpers');
const { parseFileName, suggestSku, planImport, runImport } = require('../scripts/lib/photoImport');

useTestDatabase();

describe('photo import: file names', () => {
  it('reads the SKU and photo number from a file name', () => {
    assert.deepEqual(parseFileName('MOJO-COLA-330.jpg'), { sku: 'MOJO-COLA-330', position: 1, ext: '.jpg' });
    assert.deepEqual(parseFileName('MOJO-COLA-330_2.PNG'), { sku: 'MOJO-COLA-330', position: 2, ext: '.png' });
    assert.deepEqual(parseFileName('mojo-cola-330_12.webp'), { sku: 'mojo-cola-330', position: 12, ext: '.webp' });
  });

  it('does not mistake a number at the end of a SKU for a photo number', () => {
    // AAFI-CAKE-25 really ends in "-25"; only an underscore marks an extra photo
    assert.deepEqual(parseFileName('AAFI-CAKE-25.jpg'), { sku: 'AAFI-CAKE-25', position: 1, ext: '.jpg' });
    assert.deepEqual(parseFileName('AAFI-CAKE-25_2.jpg'), { sku: 'AAFI-CAKE-25', position: 2, ext: '.jpg' });
  });

  it('suggests the closest SKU for a typo, and nothing for a stranger', () => {
    const skus = ['MOJO-COLA-330', 'MOJO-ZERO-250', 'SPEED-250'];
    assert.equal(suggestSku('MOJO-COLA-33', skus), 'MOJO-COLA-330');
    assert.equal(suggestSku('mojo-zero-205', skus), 'MOJO-ZERO-250');
    assert.equal(suggestSku('totally-different-thing', skus), null);
  });
});

describe('photo import: planning and running', () => {
  let app;
  let data;
  let Product;
  let dir;
  let uploads;
  let destroyed;

  const touch = (name, size = 2048) => fs.writeFileSync(path.join(dir, name), Buffer.alloc(size, 1));
  const fakeUpload = async (filePath) => {
    uploads.push(path.basename(filePath));
    return { url: `https://cdn.example/${path.basename(filePath)}`, publicId: `pid/${path.basename(filePath)}` };
  };
  const fakeDestroy = async (publicId) => { destroyed.push(publicId); };
  const products = () => Product.find().sort('sku');

  before(async () => {
    app = await startApp();
    data = await seedBasics(); // SKUs: T-COLA, T-LEMON, T-HIDDEN, T-PRE
    Product = require('../src/models/Product');
  });
  after(async () => {
    await app.stop();
  });

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mojo-photos-'));
    uploads = [];
    destroyed = [];
    await Product.updateMany({}, { images: [] });
  });

  it('matches files to products, ignoring case, and orders extra photos', async () => {
    touch('t-cola_3.png');
    touch('T-COLA.jpg');
    touch('T-COLA_2.JPEG');
    touch('T-LEMON.webp');
    const plan = planImport(dir, await products());

    assert.deepEqual(plan.matches.get('T-COLA').map((m) => m.file), ['T-COLA.jpg', 'T-COLA_2.JPEG', 't-cola_3.png']);
    assert.deepEqual(plan.matches.get('T-LEMON').map((m) => m.position), [1]);
    assert.deepEqual(plan.unmatched, []);
    assert.deepEqual(plan.missing.sort(), ['T-HIDDEN', 'T-PRE']);
  });

  it('reports files it cannot use, with a helpful reason', async () => {
    touch('T-COLAA.jpg'); // typo
    touch('T-COLA.gif'); // unsupported type
    touch('T-LEMON.jpg', 11 * 1024 * 1024); // too big
    touch('T-LEMON_9.jpg'); // beyond the allowed number
    touch('notes.txt');
    touch('SKU-LIST.txt'); // generated helper file: silently ignored
    touch('.hidden.jpg');
    const plan = planImport(dir, await products());
    const byFile = Object.fromEntries(plan.unmatched.map((u) => [u.file, u]));

    assert.equal(plan.matches.size, 0);
    assert.equal(byFile['T-COLAA.jpg'].suggestion, 'T-COLA');
    assert.match(byFile['T-COLA.gif'].reason, /not a supported image type/);
    assert.match(byFile['T-LEMON.jpg'].reason, /too large/);
    assert.match(byFile['T-LEMON_9.jpg'].reason, /photo number/);
    assert.match(byFile['notes.txt'].reason, /not a supported image type/);
    assert.equal(byFile['SKU-LIST.txt'], undefined);
    assert.equal(byFile['.hidden.jpg'], undefined);
  });

  it('flags two files claiming the same photo slot', async () => {
    touch('T-COLA.jpg');
    touch('T-COLA.png');
    const plan = planImport(dir, await products());
    assert.equal(plan.matches.get('T-COLA').length, 1);
    assert.match(plan.unmatched[0].reason, /duplicate photo 1/);
  });

  it('dry run changes nothing and uploads nothing', async () => {
    touch('T-COLA.jpg');
    const list = await products();
    const summary = await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy, dryRun: true });

    assert.equal(summary.wouldUpdate.length, 1);
    assert.deepEqual(uploads, []);
    assert.equal((await Product.findOne({ sku: 'T-COLA' })).images.length, 0);
  });

  it('attaches photos, with the first one as the main photo', async () => {
    touch('T-COLA.jpg');
    touch('T-COLA_2.jpg');
    touch('T-LEMON.png');
    const list = await products();
    const summary = await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy });

    assert.equal(summary.updated.length, 2);
    assert.equal(summary.filesUploaded, 3);

    const cola = await Product.findOne({ sku: 'T-COLA' });
    assert.deepEqual(cola.images.map((i) => i.url), ['https://cdn.example/T-COLA.jpg', 'https://cdn.example/T-COLA_2.jpg']);
    assert.deepEqual(cola.images.map((i) => i.isPrimary), [true, false]);
    assert.equal(cola.images[0].publicId, 'pid/T-COLA.jpg');
    assert.equal(cola.images[0].alt, 'Test Cola');
    assert.equal(cola.primaryImage, 'https://cdn.example/T-COLA.jpg');
  });

  it('shows up on the public site once attached', async () => {
    touch('T-COLA.jpg');
    const list = await products();
    await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy });

    const res = await fetch(`${app.baseUrl}/products/test-cola`);
    const body = await res.json();
    assert.equal(body.data.product.images[0].url, 'https://cdn.example/T-COLA.jpg');
  });

  it('is safe to run twice: products that already have photos are skipped', async () => {
    touch('T-COLA.jpg');
    let list = await products();
    await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy });
    uploads.length = 0;

    list = await products();
    const again = await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy });
    assert.equal(again.skipped.length, 1);
    assert.match(again.skipped[0].reason, /already has 1 photo/);
    assert.deepEqual(uploads, [], 'nothing re-uploaded');
    assert.equal((await Product.findOne({ sku: 'T-COLA' })).images.length, 1, 'no duplicates');
  });

  it('--replace swaps the photos and removes the old uploads', async () => {
    touch('T-COLA.jpg');
    let list = await products();
    await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy });

    fs.rmSync(path.join(dir, 'T-COLA.jpg'));
    touch('T-COLA.png');
    list = await products();
    const summary = await runImport({ plan: planImport(dir, list), products: list, upload: fakeUpload, destroy: fakeDestroy, replace: true });

    assert.equal(summary.updated.length, 1);
    const cola = await Product.findOne({ sku: 'T-COLA' });
    assert.deepEqual(cola.images.map((i) => i.url), ['https://cdn.example/T-COLA.png']);
    assert.deepEqual(destroyed, ['pid/T-COLA.jpg'], 'the old image is deleted from Cloudinary');
  });

  it('leaves a product untouched, and cleans up, if one of its photos fails to upload', async () => {
    touch('T-COLA.jpg');
    touch('T-COLA_2.jpg');
    touch('T-LEMON.jpg');
    const flaky = async (filePath) => {
      if (path.basename(filePath) === 'T-COLA_2.jpg') throw new Error('network error');
      return fakeUpload(filePath);
    };
    const list = await products();
    const summary = await runImport({ plan: planImport(dir, list), products: list, upload: flaky, destroy: fakeDestroy });

    assert.equal(summary.failed.length, 1);
    assert.equal(summary.failed[0].sku, 'T-COLA');
    assert.match(summary.failed[0].error, /network error/);
    assert.equal((await Product.findOne({ sku: 'T-COLA' })).images.length, 0, 'no half-finished product');
    assert.deepEqual(destroyed, ['pid/T-COLA.jpg'], 'the photo that did upload is removed again');
    assert.equal((await Product.findOne({ sku: 'T-LEMON' })).images.length, 1, 'other products still succeed');
  });
});
