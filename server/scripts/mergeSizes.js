/**
 * Join separate products that are really sizes of one product (e.g. "Frutika Mango 250ml" and
 * "Frutika Mango 1000ml") into ONE product with sizes.
 *
 *   npm run merge-sizes -- --products frutika-mango-250ml,frutika-mango-1000ml
 *   npm run merge-sizes -- --products frutika-mango-250ml,frutika-mango-1000ml --name "Frutika Mango Fruit Drink" --labels "250ml,1000ml"
 *   ... add --apply to really do it
 *
 * --products  product slugs, comma separated. The FIRST is kept and the others are folded into it.
 * --name      the name of the joined product (default: the first product's name).
 * --slug      the web address of the joined product, e.g. frutika-mango-fruit-drink (default: the first product's address).
 *             The old address stops working, so use it before the product has been shared or linked anywhere.
 * --labels    one size label per product, in the same order (default: worked out from each name or pack size).
 * --apply     without it nothing is changed: you only see what would happen.
 *
 * What happens: each product becomes a size (its SKU, pack, minimum order and stock move with it), the other
 * products' photos are added to the kept product, old inquiries that mention the products are pointed at the joined
 * product and the right size (so delivering or un-delivering them keeps adjusting the right stock), and the
 * folded-in products are deleted. Make a backup first: npm run backup
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const Product = require('../src/models/Product');
const Inquiry = require('../src/models/Inquiry');
const { planMerge } = require('./lib/mergeSizes');

const args = process.argv.slice(2);
const fromNpm = (name) => process.env[`npm_config_${name.replace(/^--/, '').replace(/-/g, '_')}`];
const flag = (name) => args.includes(name) || ['true', '1'].includes(fromNpm(name));
const option = (name) => {
  const i = args.indexOf(name);
  if (i >= 0) return args[i + 1];
  const viaNpm = fromNpm(name);
  return viaNpm && viaNpm !== 'true' ? viaNpm : undefined;
};

const main = async () => {
  const slugs = String(option('--products') || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (slugs.length < 2) throw new Error('Pass --products slug-one,slug-two (at least two product slugs, first one is kept)');
  const labels = option('--labels') ? option('--labels').split(',').map((s) => s.trim()) : undefined;
  const apply = flag('--apply');

  const target = new URL(env.mongodbUri);
  console.log(`Database: "${decodeURIComponent(target.pathname.replace('/', ''))}" on ${target.hostname}`);
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 10000 });

  const found = await Product.find({ slug: { $in: slugs } });
  const bySlug = new Map(found.map((p) => [p.slug, p]));
  const missing = slugs.filter((s) => !bySlug.has(s));
  if (missing.length) throw new Error(`No product with the slug: ${missing.join(', ')}`);

  const plan = planMerge(slugs.map((s) => bySlug.get(s)), {
    name: option('--name'),
    slug: option('--slug'),
    labels,
    makeId: () => new mongoose.Types.ObjectId().toString(),
  });

  if (plan.slug !== plan.keep.slug) {
    const taken = await Product.findOne({ slug: plan.slug, _id: { $nin: [plan.keep._id, ...plan.remove] } }).select('name');
    if (taken) throw new Error(`The slug "${plan.slug}" is already used by "${taken.name}". Choose another.`);
  }

  console.log(`\nJoined product: "${plan.name}"`);
  console.log(plan.slug === plan.keep.slug
    ? `Web address: /product/${plan.slug} (unchanged)`
    : `Web address: /product/${plan.slug} (was /product/${plan.keep.slug}, which will stop working)`);
  console.log('Sizes:');
  plan.variants.forEach((v) => console.log(`  - ${v.label}: SKU ${v.sku || '(none)'}, pack ${v.packSize || '(none)'}, min ${v.minOrderCartons} carton(s), stock ${v.stock}${v.isActive ? '' : ', switched off'}`));
  console.log(`Photos added from the other products: ${plan.imagesToAdd.length}`);
  console.log(`Products that will be deleted: ${plan.remove.length}`);
  for (const r of plan.remap) {
    const count = await Inquiry.countDocuments({ 'items.product': r.from });
    console.log(`  inquiries mentioning "${r.oldName}": ${count} (will point at size ${r.label})`);
  }

  if (!apply) {
    console.log('\nNothing was changed. Add --apply to do it (make a backup first: npm run backup).');
    return;
  }

  // 1. The kept product becomes the joined product. Its own SKU moves onto its size.
  const keep = await Product.findById(plan.keep._id);
  keep.name = plan.name;
  keep.slug = plan.slug;
  keep.sku = undefined;
  keep.packSize = undefined;
  keep.variants = plan.variants;
  keep.images.push(...plan.imagesToAdd);
  await keep.save();

  // 2. Old inquiries point at the joined product and the right size
  for (const r of plan.remap) {
    await Inquiry.updateMany(
      { 'items.product': r.from },
      { $set: { 'items.$[it].product': r.to, 'items.$[it].variant': r.variant, 'items.$[it].variantLabel': r.label } },
      { arrayFilters: [{ 'it.product': new mongoose.Types.ObjectId(r.from), 'it.variant': { $exists: false } }] }
    );
    await Inquiry.updateMany(
      { 'stockTaken.product': r.from },
      { $set: { 'stockTaken.$[st].product': r.to, 'stockTaken.$[st].variant': r.variant } },
      { arrayFilters: [{ 'st.product': new mongoose.Types.ObjectId(r.from), 'st.variant': { $exists: false } }] }
    );
  }

  // 3. The folded-in products are no longer needed (their photos now belong to the kept product, so Cloudinary is left alone)
  await Product.deleteMany({ _id: { $in: plan.remove } });

  console.log(`\n✅ Done. "${plan.name}" now has ${plan.variants.length} sizes.`);
};

main()
  .catch((err) => {
    console.error(`\n❌ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
