/**
 * Turn what the buyer sent (product, optional size, cartons) into saved inquiry lines.
 * No database here, so the rules are easy to test: the controller loads the products and passes them in.
 */
const AppError = require('../utils/AppError');
const { activeVariants, findVariant, lineName } = require('../utils/variants');

const OBJECT_ID = /^[a-f\d]{24}$/i;

/** Check each requested line and add up repeats of the same product and size. Returns [{ product, variant, cartons }]. */
const mergeItems = (items) => {
  const merged = new Map();
  for (const item of items) {
    const product = String(item?.product || '');
    const variant = item?.variant ? String(item.variant) : '';
    const cartons = Number(item?.cartons);
    if (
      !OBJECT_ID.test(product) ||
      (variant && !OBJECT_ID.test(variant)) ||
      !Number.isInteger(cartons) ||
      cartons < 1 ||
      cartons > 100000
    ) {
      throw AppError.badRequest('Each product needs a valid id and a carton quantity of at least 1');
    }
    const key = `${product}:${variant}`;
    const line = merged.get(key) || { product, variant, cartons: 0 };
    line.cartons += cartons;
    merged.set(key, line);
  }
  return [...merged.values()];
};

/**
 * @param merged   result of mergeItems
 * @param products Map of product id -> { _id, name, sku, packSize, minOrderCartons, stock, isPreorder, variants }
 */
const buildLines = (merged, products) =>
  merged.map(({ product: productId, variant: variantId, cartons }) => {
    const p = products.get(productId);
    if (!p) throw AppError.badRequest('One or more products are no longer available');

    const sizes = activeVariants(p);

    // A product with sizes: the buyer must have picked one, and stock / minimum are that size's
    if (sizes.length > 0) {
      if (!variantId) throw AppError.badRequest(`Please choose a size for "${p.name}"`);
      const v = findVariant({ variants: sizes }, variantId);
      if (!v) throw AppError.badRequest(`That size of "${p.name}" is no longer available`);

      const name = lineName(p.name, v.label);
      if (!p.isPreorder && cartons > v.stock) {
        throw AppError.badRequest(v.stock > 0 ? `Only ${v.stock} carton(s) of "${name}" are available` : `"${name}" is out of stock`);
      }
      if (v.minOrderCartons && cartons < v.minOrderCartons) {
        throw AppError.badRequest(`Minimum order for "${name}" is ${v.minOrderCartons} carton(s)`);
      }
      return {
        product: p._id,
        variant: v._id,
        variantLabel: v.label,
        name,
        sku: v.sku || p.sku,
        packSize: v.packSize || p.packSize,
        cartons,
      };
    }

    // A product without sizes works as before
    if (variantId) throw AppError.badRequest(`"${p.name}" has no sizes to choose from`);
    if (!p.isPreorder && cartons > p.stock) {
      throw AppError.badRequest(p.stock > 0 ? `Only ${p.stock} carton(s) of "${p.name}" are available` : `"${p.name}" is out of stock`);
    }
    if (p.minOrderCartons && cartons < p.minOrderCartons) {
      throw AppError.badRequest(`Minimum order for "${p.name}" is ${p.minOrderCartons} carton(s)`);
    }
    return { product: p._id, name: p.name, sku: p.sku, packSize: p.packSize, cartons };
  });

module.exports = { mergeItems, buildLines };
