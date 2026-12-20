const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { normaliseVariants, activeVariants, findVariant, lineName } = require('../src/utils/variants');
const { mergeItems, buildLines } = require('../src/services/inquiryLines');
const { planTake, planReturn } = require('../src/services/inquiryStock.service');

const P = '64b000000000000000000001';
const V250 = '64b0000000000000000000a1';
const V1000 = '64b0000000000000000000a2';
const Q = '64b000000000000000000002';

const frutika = {
  _id: P, name: 'Frutika Mango Fruit Drink', sku: undefined, packSize: undefined, isPreorder: false, stock: 70,
  variants: [
    { _id: V250, label: '250ml', sku: 'FRUT-250', packSize: '24 x 250ml', minOrderCartons: 5, stock: 50, isActive: true },
    { _id: V1000, label: '1000ml', sku: 'FRUT-1000', packSize: '12 x 1L', minOrderCartons: 2, stock: 20, isActive: true },
  ],
};
const plain = { _id: Q, name: 'Plain Cola', sku: 'COLA', packSize: '24 x 330ml', minOrderCartons: 3, stock: 10, isPreorder: false, variants: [] };
const catalogue = new Map([[P, frutika], [Q, plain]]);

const run = (items) => buildLines(mergeItems(items), catalogue);
const fails = (items, pattern) => assert.throws(() => run(items), (e) => pattern.test(e.message));

describe('cleaning the sizes an admin sends', () => {
  it('keeps only the known fields, trims, and upper-cases the SKU', () => {
    const { variants, error } = normaliseVariants([{ label: ' 250ml ', sku: ' frut-250 ', stock: '10', minOrderCartons: 2, price: 99, extra: 'x' }]);
    assert.equal(error, undefined);
    assert.deepEqual(variants, [{ label: '250ml', sku: 'FRUT-250', hsCode: undefined, packSize: undefined, minOrderCartons: 2, stock: 10, isActive: true }]);
  });

  it('keeps the HS code of a size (trimmed) and refuses one that is too long', () => {
    assert.equal(normaliseVariants([{ label: '250ml', hsCode: ' 2009.89.00 ' }]).variants[0].hsCode, '2009.89.00');
    assert.equal(normaliseVariants([{ label: '250ml', hsCode: '' }]).variants[0].hsCode, undefined);
    assert.match(normaliseVariants([{ label: '250ml', hsCode: '1'.repeat(21) }]).error, /HS code/);
  });

  it('keeps the id of an existing size so old inquiries still point at it', () => {
    assert.equal(normaliseVariants([{ _id: V250, label: '250ml' }]).variants[0]._id, V250);
    assert.equal(normaliseVariants([{ _id: 'nonsense', label: '250ml' }]).variants[0]._id, undefined);
  });

  it('rejects a missing label, a repeated label or SKU, and bad numbers', () => {
    assert.match(normaliseVariants([{ label: ' ' }]).error, /needs a label/);
    assert.match(normaliseVariants([{ label: '250ml' }, { label: '250ML' }]).error, /twice/);
    assert.match(normaliseVariants([{ label: 'a', sku: 'x' }, { label: 'b', sku: 'X' }]).error, /two sizes/);
    assert.match(normaliseVariants([{ label: 'a', stock: -1 }]).error, /Stock/);
    assert.match(normaliseVariants([{ label: 'a', minOrderCartons: 0 }]).error, /Minimum/);
    assert.match(normaliseVariants('nope').error, /list/);
    assert.match(normaliseVariants(Array.from({ length: 21 }, (_, i) => ({ label: `s${i}` }))).error, /at most 20/);
  });

  it('treats no sizes as an empty list, and hides switched-off sizes from buyers', () => {
    assert.deepEqual(normaliseVariants(undefined).variants, []);
    const product = { variants: [{ _id: 1, isActive: true }, { _id: 2, isActive: false }] };
    assert.deepEqual(activeVariants(product).map((v) => v._id), [1]);
    assert.equal(findVariant(product, '2')._id, 2);
    assert.equal(lineName('Frutika', '250ml'), 'Frutika – 250ml');
    assert.equal(lineName('Plain Cola'), 'Plain Cola');
  });
});

describe('inquiry lines for products with sizes', () => {
  it('saves the size on the line and uses that size SKU, pack and name', () => {
    const [line] = run([{ product: P, variant: V250, cartons: 6 }]);
    assert.equal(line.name, 'Frutika Mango Fruit Drink – 250ml');
    assert.equal(line.variantLabel, '250ml');
    assert.equal(line.sku, 'FRUT-250');
    assert.equal(line.packSize, '24 x 250ml');
    assert.equal(String(line.variant), V250);
  });

  it('lets a buyer order two sizes of the same product as two lines, and adds up repeats of one size', () => {
    const lines = run([
      { product: P, variant: V250, cartons: 5 },
      { product: P, variant: V1000, cartons: 2 },
      { product: P, variant: V250, cartons: 1 },
    ]);
    assert.deepEqual(lines.map((l) => [l.variantLabel, l.cartons]), [['250ml', 6], ['1000ml', 2]]);
  });

  it('requires a size for a product that has sizes', () => {
    fails([{ product: P, cartons: 5 }], /choose a size/);
  });

  it('rejects an unknown or switched-off size, and a size on a product without sizes', () => {
    fails([{ product: P, variant: '64b0000000000000000000ff', cartons: 5 }], /no longer available/);
    const off = { ...frutika, variants: [{ ...frutika.variants[0], isActive: false }, frutika.variants[1]] };
    assert.throws(() => buildLines(mergeItems([{ product: P, variant: V250, cartons: 5 }]), new Map([[P, off]])), /no longer available/);
    fails([{ product: Q, variant: V250, cartons: 3 }], /no sizes/);
  });

  it('checks stock and minimum against the chosen size, not the whole product', () => {
    fails([{ product: P, variant: V1000, cartons: 21 }], /Only 20 carton\(s\) of "Frutika Mango Fruit Drink – 1000ml"/);
    fails([{ product: P, variant: V250, cartons: 4 }], /Minimum order .* is 5/);
    assert.equal(run([{ product: P, variant: V1000, cartons: 20 }])[0].cartons, 20);
  });

  it('still works for a product without sizes, and allows pre-orders over stock', () => {
    assert.equal(run([{ product: Q, cartons: 3 }])[0].name, 'Plain Cola');
    fails([{ product: Q, cartons: 11 }], /Only 10/);
    fails([{ product: Q, cartons: 2 }], /Minimum order/);
    const pre = { ...frutika, isPreorder: true };
    assert.equal(buildLines(mergeItems([{ product: P, variant: V1000, cartons: 500 }]), new Map([[P, pre]]))[0].cartons, 500);
  });

  it('rejects bad ids and quantities, and unknown products', () => {
    assert.throws(() => mergeItems([{ product: 'x', cartons: 1 }]), /valid id/);
    assert.throws(() => mergeItems([{ product: P, variant: 'x', cartons: 1 }]), /valid id/);
    assert.throws(() => mergeItems([{ product: P, cartons: 0 }]), /valid id/);
    assert.throws(() => run([{ product: '64b0000000000000000000ee', cartons: 1 }]), /no longer available/);
  });
});

describe('stock for products with sizes', () => {
  const stockNow = new Map([[P, { stock: 70, isPreorder: false, variants: { [V250]: 50, [V1000]: 20 } }]]);

  it('takes from the stock of the size that was ordered', () => {
    const [line] = planTake([{ product: P, variant: V1000, name: 'Frutika – 1000ml', cartons: 8 }], stockNow);
    assert.equal(line.status, 'ok');
    assert.equal(line.variant, V1000);
    assert.equal(line.stockBefore, 20);
    assert.equal(line.stockAfter, 12);
  });

  it('is short when that size has less than ordered, even if the product total would cover it', () => {
    const [line] = planTake([{ product: P, variant: V1000, name: 'x', cartons: 30 }], stockNow);
    assert.equal(line.status, 'short');
    assert.equal(line.take, 20);
    assert.equal(line.short, 10);
  });

  it('reports a deleted size as missing, and gives stock back to the same size', () => {
    const [gone] = planTake([{ product: P, variant: '64b0000000000000000000ff', name: 'x', cartons: 1 }], stockNow);
    assert.equal(gone.status, 'missing');
    const [back] = planReturn([{ product: P, variant: V250, name: 'x', cartons: 5 }], stockNow);
    assert.equal(back.stockBefore, 50);
    assert.equal(back.stockAfter, 55);
  });
});
