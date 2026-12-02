/**
 * Bulk product-photo importer.
 *
 *   npm run import:photos -- --list                      show every SKU and whether it has photos
 *   npm run import:photos -- --dry-run                   check the folder, change nothing
 *   npm run import:photos                                upload and attach the photos
 *   npm run import:photos -- --replace                   also replace photos products already have
 *   npm run import:photos -- "D:\\some\\folder"            use another folder
 *
 * Default folder: <project>/product-photos   (created if missing, kept out of git)
 * Name each photo after the product's SKU:  MOJO-COLA-330.jpg   (extras: MOJO-COLA-330_2.jpg)
 * Needs the CLOUDINARY_* values in server/.env (not needed for --list / --dry-run).
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const env = require('../src/config/env');
const Product = require('../src/models/Product');
const { planImport, runImport } = require('./lib/photoImport');

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const folder = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '../../product-photos'));
const dryRun = flag('--dry-run');
const listOnly = flag('--list');
const replace = flag('--replace');

const cloudinaryReady = Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);

const printKeysHelp = () => {
  console.error(`
❌ Cloudinary is not set up yet, so photos can't be uploaded.

   1. Create a free account at https://cloudinary.com
   2. Open the Dashboard and copy the three values: Cloud name, API key, API secret
   3. Put them in server/.env:
        CLOUDINARY_CLOUD_NAME=...
        CLOUDINARY_API_KEY=...
        CLOUDINARY_API_SECRET=...
   4. Run this command again.

   (You can still use --list and --dry-run without the keys.)
`);
};

const hr = () => console.log('─'.repeat(78));

const main = async () => {
  fs.mkdirSync(folder, { recursive: true });
  const target = new URL(env.mongodbUri);
  console.log(`Folder:   ${folder}`);
  console.log(`Database: "${decodeURIComponent(target.pathname.replace('/', '')) || 'test'}" on ${target.hostname}`);

  await mongoose.connect(env.mongodbUri);
  const products = await Product.find().sort('sku');

  // ── --list ───────────────────────────────────────────────
  if (listOnly) {
    hr();
    console.log('SKU'.padEnd(22) + 'Photos'.padEnd(8) + 'Product');
    hr();
    for (const p of products) {
      console.log(String(p.sku).padEnd(22) + String(p.images.length).padEnd(8) + p.name);
    }
    hr();
    const lines = [
      'Name each photo after the product SKU, then run:  npm run import:photos',
      'Extra photos of the same product: add _2, _3 ...   e.g. MOJO-COLA-330.jpg, MOJO-COLA-330_2.jpg',
      'Supported: .jpg .jpeg .png .webp   (max 10 MB each)',
      '',
      ...products.map((p) => `${String(p.sku).padEnd(22)} ${p.images.length ? `(has ${p.images.length} photo(s))`.padEnd(20) : '(needs a photo)'.padEnd(20)} ${p.name}`),
    ];
    fs.writeFileSync(path.join(folder, 'SKU-LIST.txt'), lines.join('\n') + '\n');
    console.log(`\nA copy of this list was saved to ${path.join(folder, 'SKU-LIST.txt')}`);
    console.log(`${products.filter((p) => p.images.length === 0).length} of ${products.length} products still need a photo.`);
    return;
  }

  // ── plan ─────────────────────────────────────────────────
  const plan = planImport(folder, products);
  const photoCount = [...plan.matches.values()].reduce((n, l) => n + l.length, 0);
  console.log(`\nFound ${photoCount} photo(s) for ${plan.matches.size} product(s).`);

  if (plan.unmatched.length) {
    console.log('\n⚠️  Files that were NOT matched (they will be ignored):');
    for (const u of plan.unmatched) {
      console.log(`   • ${u.file} — ${u.reason}${u.suggestion ? `  → did you mean "${u.suggestion}"?` : ''}`);
    }
  }

  if (plan.matches.size === 0) {
    console.log('\nNothing to import. Put photos named after SKUs into the folder above (see --list).');
    return;
  }

  if (!dryRun && !cloudinaryReady) {
    printKeysHelp();
    process.exitCode = 1;
    return;
  }

  // ── run ──────────────────────────────────────────────────
  let upload;
  let destroy;
  if (cloudinaryReady) {
    const cloudinary = require('../src/config/cloudinary');
    upload = async (filePath) => {
      const r = await cloudinary.uploader.upload(filePath, {
        folder: 'mojo-ecommerce', // same folder and size limit as uploads from the admin form
        resource_type: 'image',
        transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }],
      });
      return { url: r.secure_url, publicId: r.public_id };
    };
    destroy = async (publicId) => { await cloudinary.uploader.destroy(publicId); };
  }

  console.log(dryRun ? '\nDRY RUN — nothing will be uploaded or changed.\n' : '\nUploading...\n');
  const summary = await runImport({ plan, products, upload, destroy, replace, dryRun, log: console.log });

  hr();
  if (dryRun) {
    for (const w of summary.wouldUpdate) {
      console.log(`✔ ${w.sku.padEnd(20)} ${w.files.length} photo(s)${w.replacing ? `  (replaces ${w.replacing})` : ''}  ←  ${w.files.join(', ')}`);
    }
  } else {
    for (const u of summary.updated) console.log(`✔ ${u.sku.padEnd(20)} ${u.photos} photo(s) attached  (${u.name})`);
  }
  for (const s of summary.skipped) console.log(`↷ ${s.sku.padEnd(20)} skipped — ${s.reason}`);
  for (const f of summary.failed) console.log(`✖ ${f.sku.padEnd(20)} FAILED — ${f.error}  (product left unchanged)`);
  hr();

  if (dryRun) {
    console.log(`Would update ${summary.wouldUpdate.length} product(s). Run without --dry-run to do it.`);
  } else {
    console.log(`Updated ${summary.updated.length} product(s), ${summary.filesUploaded} file(s) uploaded, ${summary.skipped.length} skipped, ${summary.failed.length} failed.`);
    if (summary.failed.length) process.exitCode = 1;
  }
  if (plan.missing.length) {
    console.log(`${plan.missing.length} product(s) have no file in the folder yet — run with --list to see which.`);
  }
};

main()
  .catch((err) => {
    console.error('\n❌ Import failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
