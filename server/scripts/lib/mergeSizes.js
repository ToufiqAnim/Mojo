/**
 * Plan for joining several separate products (e.g. "Frutika Mango 250ml" and "Frutika Mango 1000ml")
 * into ONE product with sizes. Pure (no database): the CLI in ../mergeSizes.js loads the products,
 * shows this plan, and only changes anything when run with --apply.
 */
const { lineName } = require('../../src/utils/variants');

const SIZE_TOKEN = /(\d+(?:[.,]\d+)?)\s?(ml|ltr|l|gm|g|kg|oz|pcs)\b/i;

/** "Frutika Mango Fruit Drink 250ml" -> "250ml". Returns null when no size can be found. */
const inferLabel = (product) => {
  for (const text of [product.name, product.packSize]) {
    const m = SIZE_TOKEN.exec(text || '');
    if (m) return `${m[1].replace(',', '.')}${m[2].toLowerCase()}`;
  }
  return null;
};

/**
 * @param products  the products to join; the FIRST one is kept, the rest are folded into it
 * @param opts      { name?: new name, slug?: new web address (e.g. "frutika-mango-fruit-drink"), labels?: one size label per product, makeId: () => id }
 * @returns {{ keep, name, slug, variants, imagesToAdd, remap, remove }}  or throws Error with a clear message
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const planMerge = (products, { name, slug, labels, makeId }) => {
  if (!Array.isArray(products) || products.length < 2) throw new Error('Give at least two products to join');
  if (labels && labels.length !== products.length) {
    throw new Error(`You gave ${labels.length} size label(s) for ${products.length} products: one label per product, in the same order`);
  }
  const already = products.find((p) => p.variants && p.variants.length > 0);
  if (already) throw new Error(`"${already.name}" already has sizes, so it cannot be joined`);

  const resolved = products.map((p, i) => (labels ? String(labels[i]).trim() : inferLabel(p)));
  const missing = products.filter((_, i) => !resolved[i]);
  if (missing.length) {
    throw new Error(`Could not work out the size of: ${missing.map((p) => `"${p.name}"`).join(', ')}. Pass --labels "250ml,1000ml" (one per product, in order).`);
  }
  const lower = resolved.map((l) => l.toLowerCase());
  if (new Set(lower).size !== lower.length) throw new Error(`Two products have the same size (${resolved.join(', ')}). Pass --labels to name them.`);

  const [keep, ...others] = products;
  const finalName = (name || keep.name).trim();
  const finalSlug = slug === undefined ? keep.slug : String(slug).trim();
  if (slug !== undefined && !SLUG.test(finalSlug)) {
    throw new Error(`The slug "${slug}" is not valid: use only lowercase letters, numbers and single hyphens, e.g. frutika-mango-fruit-drink`);
  }

  const variants = products.map((p, i) => ({
    _id: makeId(),
    label: resolved[i],
    sku: p.sku || undefined,
    packSize: p.packSize || undefined,
    minOrderCartons: p.minOrderCartons || 1,
    stock: p.stock || 0,
    isActive: p.isActive !== false,
  }));

  const have = new Set((keep.images || []).map((img) => img.url));
  const imagesToAdd = others.flatMap((p) => p.images || []).filter((img) => {
    if (have.has(img.url)) return false;
    have.add(img.url);
    return true;
  });

  // Inquiries that pointed at an old product must point at the joined product and its size
  const remap = products.map((p, i) => ({
    from: String(p._id),
    to: String(keep._id),
    variant: variants[i]._id,
    label: resolved[i],
    oldName: p.name,
  }));

  return { keep, name: finalName, slug: finalSlug, variants, imagesToAdd, remap, remove: others.map((p) => String(p._id)) };
};

module.exports = { planMerge, inferLabel, lineName };
