// Pure logic only (no database needed): what delivering / un-delivering would do to the stock.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { planTake, planReturn, stockAction } = require('../src/services/inquiryStock.service');

const products = new Map([
  ['a', { stock: 50, isPreorder: false }],
  ['b', { stock: 4, isPreorder: false }],
  ['pre', { stock: 0, isPreorder: true }],
  ['zero', { stock: 0, isPreorder: false }],
]);

describe('stock plan when an inquiry is delivered', () => {
  it('takes the full amount when there is enough stock', () => {
    const [line] = planTake([{ product: 'a', name: 'Cola', cartons: 20 }], products);
    assert.deepEqual(
      { status: line.status, take: line.take, short: line.short, before: line.stockBefore, after: line.stockAfter },
      { status: 'ok', take: 20, short: 0, before: 50, after: 30 }
    );
  });

  it('takes only what exists, never below zero, and reports the shortfall', () => {
    const [line] = planTake([{ product: 'b', name: 'Lemon', cartons: 10 }], products);
    assert.equal(line.status, 'short');
    assert.equal(line.take, 4);
    assert.equal(line.short, 6);
    assert.equal(line.stockAfter, 0);
  });

  it('handles products with no stock at all', () => {
    const [line] = planTake([{ product: 'zero', name: 'Empty', cartons: 3 }], products);
    assert.equal(line.take, 0);
    assert.equal(line.short, 3);
    assert.equal(line.stockAfter, 0);
  });

  it('leaves pre-order products alone', () => {
    const [line] = planTake([{ product: 'pre', name: 'Pre', cartons: 5 }], products);
    assert.equal(line.status, 'preorder');
    assert.equal(line.take, 0);
    assert.equal(line.stockAfter, 0);
  });

  it('skips products that no longer exist', () => {
    const [line] = planTake([{ product: 'gone', name: 'Deleted', cartons: 5 }], products);
    assert.equal(line.status, 'missing');
    assert.equal(line.take, 0);
  });
});

describe('stock plan when a delivered inquiry is moved back', () => {
  it('gives back exactly what was taken', () => {
    const [line] = planReturn([{ product: 'b', name: 'Lemon', cartons: 4 }], products);
    assert.equal(line.give, 4);
    assert.equal(line.stockBefore, 4);
    assert.equal(line.stockAfter, 8);
  });

  it('skips products that no longer exist', () => {
    const [line] = planReturn([{ product: 'gone', name: 'Deleted', cartons: 4 }], products);
    assert.equal(line.status, 'missing');
    assert.equal(line.give, 0);
  });
});

describe('which status changes touch the stock', () => {
  const fresh = {};
  const delivered = { stockTakenAt: new Date() };

  it('only "delivered" takes stock, and only once', () => {
    assert.equal(stockAction(fresh, 'delivered'), 'take');
    assert.equal(stockAction(delivered, 'delivered'), 'none');
  });

  it('leaving "delivered" gives the stock back', () => {
    for (const status of ['new', 'contacted', 'negotiating', 'won', 'ready_for_delivery', 'lost']) {
      assert.equal(stockAction(delivered, status), 'return', status);
    }
  });

  it('every other change leaves stock alone', () => {
    for (const status of ['contacted', 'negotiating', 'won', 'ready_for_delivery', 'lost']) {
      assert.equal(stockAction(fresh, status), 'none', status);
    }
  });
});
