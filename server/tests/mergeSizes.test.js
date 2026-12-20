const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { planMerge, inferLabel } = require('../scripts/lib/mergeSizes');

let n = 0;
const makeId = () => `v${++n}`;
const prod = (id, name, extra = {}) => ({ _id: id, name, sku: undefined, packSize: undefined, stock: 0, minOrderCartons: 1, isActive: true, images: [], variants: [], ...extra });

describe('joining separate products into one product with sizes', () => {
  const small = prod('p1', 'Frutika Mango Fruit Drink 250ml', { sku: 'FRUT-250', packSize: '24 x 250ml', stock: 40, minOrderCartons: 5, images: [{ url: 'a.jpg' }] });
  const big = prod('p2', 'Frutika Mango Fruit Drink 1000ml', { sku: 'FRUT-1000', packSize: '12 x 1L', stock: 10, minOrderCartons: 2, images: [{ url: 'a.jpg' }, { url: 'b.jpg' }] });

  it('works out the size from the name and moves each product data onto its size', () => {
    const plan = planMerge([small, big], { name: 'Frutika Mango Fruit Drink', makeId });
    assert.equal(plan.name, 'Frutika Mango Fruit Drink');
    assert.deepEqual(plan.variants.map((v) => [v.label, v.sku, v.packSize, v.minOrderCartons, v.stock]), [
      ['250ml', 'FRUT-250', '24 x 250ml', 5, 40],
      ['1000ml', 'FRUT-1000', '12 x 1L', 2, 10],
    ]);
  });

  it('keeps the first product, removes the rest, and adds only photos it does not have yet', () => {
    const plan = planMerge([small, big], { makeId });
    assert.equal(plan.keep._id, 'p1');
    assert.equal(plan.name, 'Frutika Mango Fruit Drink 250ml', 'defaults to the first name when none is given');
    assert.deepEqual(plan.remove, ['p2']);
    assert.deepEqual(plan.imagesToAdd, [{ url: 'b.jpg' }]);
  });

  it('points each old product at its own size, including the kept product itself', () => {
    const plan = planMerge([small, big], { makeId });
    assert.deepEqual(plan.remap.map((r) => [r.from, r.to, r.label]), [['p1', 'p1', '250ml'], ['p2', 'p1', '1000ml']]);
    assert.deepEqual(plan.remap.map((r) => r.variant), plan.variants.map((v) => v._id));
  });

  it('uses the labels you give, in order', () => {
    const plan = planMerge([prod('a', 'Cola'), prod('b', 'Cola big')], { labels: ['Small', 'Large'], makeId });
    assert.deepEqual(plan.variants.map((v) => v.label), ['Small', 'Large']);
  });

  it('keeps a switched-off product switched off as a size', () => {
    const plan = planMerge([small, prod('p3', 'Frutika 500ml', { isActive: false })], { makeId });
    assert.equal(plan.variants[1].isActive, false);
  });

  it('refuses when it cannot tell the sizes apart or the input is wrong', () => {
    assert.throws(() => planMerge([prod('a', 'Cola'), prod('b', 'Cola Zero')], { makeId }), /Could not work out the size/);
    assert.throws(() => planMerge([small, prod('p4', 'Frutika 250ml')], { makeId }), /same size/);
    assert.throws(() => planMerge([small], { makeId }), /at least two/);
    assert.throws(() => planMerge([small, big], { labels: ['250ml'], makeId }), /one label per product/);
    assert.throws(() => planMerge([small, prod('p5', 'X 500ml', { variants: [{ label: 'a' }] })], { makeId }), /already has sizes/);
  });

  it('keeps the first product web address unless a new slug is given, and checks the slug is valid', () => {
    const withSlug = (extra) => planMerge([{ ...small, slug: 'frutika-250' }, big], { makeId, ...extra });
    assert.equal(withSlug({}).slug, 'frutika-250');
    assert.equal(withSlug({ slug: ' frutika-mango-fruit-drink ' }).slug, 'frutika-mango-fruit-drink');
    for (const bad of ['Frutika Mango', 'frutika--mango', '-frutika', 'frutika_mango', '']) {
      assert.throws(() => withSlug({ slug: bad }), /not valid/, `"${bad}" should be refused`);
    }
  });

  it('reads sizes like 1L, 1.5 L, 500 g and 2kg', () => {
    assert.equal(inferLabel({ name: 'Water 1L' }), '1l');
    assert.equal(inferLabel({ name: 'Water 1,5 L' }), '1.5l');
    assert.equal(inferLabel({ name: 'Flour 500 g' }), '500g');
    assert.equal(inferLabel({ name: 'Rice', packSize: '2kg x 10' }), '2kg');
    assert.equal(inferLabel({ name: 'Plain' }), null);
  });
});
