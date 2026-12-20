/**
 * Sizes ("variants") of a product, e.g. 250ml and 1000ml of the same drink.
 * Each size has its own label, SKU, pack, minimum order and stock. Everything here is pure (no database).
 */

const MAX_VARIANTS = 20;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Clean the sizes an admin sends: keep only the known fields, trim text, make numbers whole.
 * Returns { variants, error }. A size keeps its `_id` when it has one, so inquiries that point at it stay valid.
 */
const normaliseVariants = (input) => {
  if (input === undefined || input === null) return { variants: [] };
  if (!Array.isArray(input)) return { variants: [], error: 'Sizes must be a list' };
  if (input.length > MAX_VARIANTS) return { variants: [], error: `A product can have at most ${MAX_VARIANTS} sizes` };

  const seenLabels = new Set();
  const seenSkus = new Set();
  const variants = [];

  for (const raw of input) {
    const label = text(raw?.label);
    if (!label) return { variants: [], error: 'Each size needs a label, for example 250ml' };
    if (label.length > 40) return { variants: [], error: 'A size label cannot be longer than 40 characters' };

    const labelKey = label.toLowerCase();
    if (seenLabels.has(labelKey)) return { variants: [], error: `The size "${label}" is listed twice` };
    seenLabels.add(labelKey);

    const sku = text(raw?.sku).toUpperCase();
    if (sku) {
      if (seenSkus.has(sku)) return { variants: [], error: `The SKU "${sku}" is used for two sizes` };
      seenSkus.add(sku);
    }

    const stock = Number(raw?.stock ?? 0);
    const min = Number(raw?.minOrderCartons ?? 1);
    if (!Number.isInteger(stock) || stock < 0) return { variants: [], error: `Stock for "${label}" must be a whole number, 0 or more` };
    if (!Number.isInteger(min) || min < 1) return { variants: [], error: `Minimum order for "${label}" must be a whole number, 1 or more` };

    const hsCode = text(raw?.hsCode);
    if (hsCode.length > 20) return { variants: [], error: `The HS code for "${label}" cannot be longer than 20 characters` };

    const variant = {
      label,
      sku: sku || undefined,
      hsCode: hsCode || undefined,
      packSize: text(raw?.packSize) || undefined,
      minOrderCartons: min,
      stock,
      isActive: raw?.isActive !== false,
    };
    if (raw?._id && /^[a-f\d]{24}$/i.test(String(raw._id))) variant._id = String(raw._id);
    variants.push(variant);
  }

  return { variants };
};

/** The sizes buyers can choose (inactive ones are hidden). */
const activeVariants = (product) => (product?.variants || []).filter((v) => v.isActive !== false);

const findVariant = (product, variantId) =>
  (product?.variants || []).find((v) => String(v._id) === String(variantId)) || null;

/** The name saved on an inquiry line: the product name with the size. */
const lineName = (productName, label) => (label ? `${productName} – ${label}` : productName);

module.exports = { MAX_VARIANTS, normaliseVariants, activeVariants, findVariant, lineName };
