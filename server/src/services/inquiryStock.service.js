/**
 * Stock changes that follow an inquiry's delivery.
 *
 *   - Marking an inquiry "delivered" takes its cartons out of stock (never below 0).
 *   - Moving a delivered inquiry back to any other status puts back exactly what was taken.
 *
 * The inquiry remembers what it took (`stockTaken`, `stockTakenAt`), so doing it twice or
 * toggling the status back and forth can never count the same cartons twice.
 * A line for a product with sizes takes from (and returns to) that size's stock.
 * The plan* functions are pure (no database) so they are easy to test.
 */
const Inquiry = require('../models/Inquiry');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');

/**
 * What delivering would do to each product.
 * @param {Array<{product, name, cartons}>} items  the inquiry's lines
 * @param {Map<string, {stock:number,isPreorder:boolean,variants?:Record<string,number>}>} products  current product data by id
 *   (`variants` maps a size's id to its stock)
 */
const planTake = (items, products) =>
  items.map((item) => {
    const id = String(item.product);
    const p = products.get(id);
    const variant = item.variant ? String(item.variant) : undefined;
    const base = { product: id, ...(variant ? { variant } : {}), name: item.name, cartons: item.cartons };
    if (!p) return { ...base, status: 'missing', stockBefore: null, take: 0, short: 0, stockAfter: null };
    // A line with a size uses that size's stock; if the size was deleted since, it cannot be taken from
    const stock = variant ? p.variants?.[variant] : p.stock;
    if (stock === undefined) return { ...base, status: 'missing', stockBefore: null, take: 0, short: 0, stockAfter: null };
    if (p.isPreorder) return { ...base, status: 'preorder', stockBefore: stock, take: 0, short: 0, stockAfter: stock };
    const take = Math.min(Math.max(stock, 0), item.cartons);
    return {
      ...base,
      status: take < item.cartons ? 'short' : 'ok',
      stockBefore: stock,
      take,
      short: item.cartons - take,
      stockAfter: stock - take,
    };
  });

/** What changing a delivered inquiry back would give back to each product. */
const planReturn = (taken, products) =>
  taken.map((line) => {
    const id = String(line.product);
    const p = products.get(id);
    const variant = line.variant ? String(line.variant) : undefined;
    const base = { product: id, ...(variant ? { variant } : {}), name: line.name, cartons: line.cartons };
    if (!p) return { ...base, status: 'missing', stockBefore: null, give: 0, stockAfter: null };
    const stock = variant ? p.variants?.[variant] : p.stock;
    if (stock === undefined) return { ...base, status: 'missing', stockBefore: null, give: 0, stockAfter: null };
    return { ...base, status: 'ok', stockBefore: stock, give: line.cartons, stockAfter: stock + line.cartons };
  });

const loadProducts = async (ids) => {
  const found = await Product.find({ _id: { $in: ids } }).select('stock isPreorder variants');
  return new Map(
    found.map((p) => [
      String(p._id),
      {
        stock: p.stock,
        isPreorder: p.isPreorder,
        variants: Object.fromEntries((p.variants || []).map((v) => [String(v._id), v.stock])),
      },
    ])
  );
};

/** 'take' | 'return' | 'none': what moving this inquiry to `nextStatus` does to stock. */
const stockAction = (inquiry, nextStatus) => {
  const taken = Boolean(inquiry.stockTakenAt);
  if (nextStatus === 'delivered' && !taken) return 'take';
  if (nextStatus !== 'delivered' && taken) return 'return';
  return 'none';
};

/** Shown in the confirmation dialog before anything changes. */
const previewTransition = async (inquiry, nextStatus) => {
  const action = stockAction(inquiry, nextStatus);
  if (action === 'none') return { action, lines: [] };
  if (action === 'take') {
    const products = await loadProducts(inquiry.items.map((i) => i.product));
    return { action, lines: planTake(inquiry.items, products) };
  }
  const taken = inquiry.stockTaken || [];
  const products = await loadProducts(taken.map((t) => t.product));
  return { action, lines: planReturn(taken, products) };
};

/** Save the new stock number (the Product model also keeps `isInStock` in step). */
const setStock = async (productId, delta, variantId) => {
  const product = await Product.findById(productId);
  if (!product) return null;
  if (variantId) {
    // The product's own stock is the total of its sizes; the model works it out when it saves
    const variant = product.variants.id(variantId);
    if (!variant) return null;
    variant.stock = Math.max(0, variant.stock + delta);
  } else {
    product.stock = Math.max(0, product.stock + delta);
  }
  await product.save({ validateModifiedOnly: true });
  return product;
};

/** Mark delivered and take the stock. Returns the updated inquiry. */
const deliver = async (inquiryId) => {
  // Claim the inquiry first: only one request can win, so the stock is never taken twice.
  // (new: false returns the inquiry as it was, with its previous status, in case we have to undo.)
  const before = await Inquiry.findOneAndUpdate(
    { _id: inquiryId, stockTakenAt: null },
    { status: 'delivered', stockTakenAt: new Date(), stockTaken: [] },
    { new: false }
  );
  if (!before) throw new AppError('This inquiry was already marked delivered', 409, 'ALREADY_DELIVERED');

  const done = [];
  try {
    const products = await loadProducts(before.items.map((i) => i.product));
    for (const line of planTake(before.items, products)) {
      if (line.take > 0) {
        await setStock(line.product, -line.take, line.variant);
        done.push({ product: line.product, ...(line.variant ? { variant: line.variant } : {}), name: line.name, cartons: line.take });
      }
    }
    return await Inquiry.findByIdAndUpdate(inquiryId, { stockTaken: done }, { new: true });
  } catch (err) {
    // Undo whatever was taken and release the claim, so nothing is left half-done
    for (const d of done) await setStock(d.product, d.cartons, d.variant).catch(() => {});
    await Inquiry.updateOne({ _id: inquiryId }, { status: before.status, $unset: { stockTakenAt: 1, stockTaken: 1 } });
    throw err;
  }
};

/** Move a delivered inquiry to another status and put its stock back. */
const undeliver = async (inquiryId, nextStatus) => {
  // Read what was taken, and release the claim, in one atomic step
  const before = await Inquiry.findOneAndUpdate(
    { _id: inquiryId, stockTakenAt: { $ne: null } },
    { status: nextStatus, $unset: { stockTakenAt: 1, stockTaken: 1 } },
    { new: false }
  );
  if (!before) throw new AppError('This inquiry has no delivered stock to return', 409, 'NOT_DELIVERED');

  for (const line of before.stockTaken || []) {
    if (line.cartons > 0) await setStock(line.product, line.cartons, line.variant);
  }
  return Inquiry.findById(inquiryId);
};

module.exports = { planTake, planReturn, stockAction, previewTransition, deliver, undeliver };
