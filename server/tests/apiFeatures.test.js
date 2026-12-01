const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const APIFeatures = require('../src/utils/apiFeatures');
const escapeRegex = require('../src/utils/escapeRegex');
const escapeHtml = require('../src/utils/escapeHtml');

/** A stand-in for a Mongoose query that just records what was asked of it. */
const fakeQuery = () => {
  const calls = { find: [], sort: [], select: [], skip: [], limit: [] };
  const q = {
    find: (v) => { calls.find.push(v); return q; },
    sort: (v) => { calls.sort.push(v); return q; },
    select: (v) => { calls.select.push(v); return q; },
    skip: (v) => { calls.skip.push(v); return q; },
    limit: (v) => { calls.limit.push(v); return q; },
  };
  return { q, calls };
};

describe('APIFeatures (query-string safety)', () => {
  const opts = { filterableFields: ['category', 'price', 'tags'], sortableFields: ['name', 'createdAt'], selectableFields: ['name', 'slug'] };

  it('only applies whitelisted filter fields', () => {
    const { q, calls } = fakeQuery();
    new APIFeatures(q, { category: 'abc', isActive: 'false', role: 'admin', $where: '1' }, opts).filter();
    assert.deepEqual(calls.find[0], { category: 'abc' });
  });

  it('only allows the safe comparison operators', () => {
    const { q, calls } = fakeQuery();
    new APIFeatures(q, { price: { gte: '5', lt: '9', $ne: '1', $where: 'x', regex: '.*' } }, opts).filter();
    assert.deepEqual(calls.find[0], { price: { $gte: '5', $lt: '9' } });
  });

  it('turns "in" into a list of strings and ignores objects as values', () => {
    const { q, calls } = fakeQuery();
    new APIFeatures(q, { tags: { in: 'a,b' }, category: { $gt: '' } }, opts).filter();
    assert.deepEqual(calls.find[0], { tags: { $in: ['a', 'b'] } });
  });

  it('escapes regex characters in search', () => {
    const { q, calls } = fakeQuery();
    new APIFeatures(q, { search: '.*(a+)+$' }, opts).search(['name']);
    const re = calls.find[0].$or[0].name;
    assert.ok(re instanceof RegExp);
    assert.equal(re.test('anything at all'), false, 'must not behave like a wildcard');
    assert.equal(re.test('x .*(a+)+$ y'), true, 'must match the literal text');
  });

  it('ignores empty or non-string search', () => {
    const { q, calls } = fakeQuery();
    new APIFeatures(q, { search: '   ' }, opts).search();
    new APIFeatures(q, { search: { $ne: 1 } }, opts).search();
    assert.equal(calls.find.length, 0);
  });

  it('only sorts by whitelisted fields, newest first by default', () => {
    let f = fakeQuery();
    new APIFeatures(f.q, { sort: '-price,name,-createdAt' }, opts).sort();
    assert.equal(f.calls.sort[0], 'name -createdAt');
    f = fakeQuery();
    new APIFeatures(f.q, { sort: 'password' }, opts).sort();
    assert.equal(f.calls.sort[0], '-createdAt');
    f = fakeQuery();
    new APIFeatures(f.q, {}, opts).sort();
    assert.equal(f.calls.sort[0], '-createdAt');
  });

  it('only selects whitelisted fields and falls back to the default projection', () => {
    let f = fakeQuery();
    new APIFeatures(f.q, { fields: 'name,password,price' }, opts).limitFields();
    assert.equal(f.calls.select[0], 'name');
    f = fakeQuery();
    new APIFeatures(f.q, { fields: 'password' }, { ...opts, defaultSelect: '-__v -price' }).limitFields();
    assert.equal(f.calls.select[0], '-__v -price');
  });

  it('paginates safely', () => {
    let f = fakeQuery();
    const a = new APIFeatures(f.q, { page: '3', limit: '10' }, opts).paginate();
    assert.deepEqual([f.calls.skip[0], f.calls.limit[0], a.page, a.limit], [20, 10, 3, 10]);
    f = fakeQuery();
    new APIFeatures(f.q, { page: '-4', limit: '999999' }, opts).paginate();
    assert.deepEqual([f.calls.skip[0], f.calls.limit[0]], [0, 50]);
    f = fakeQuery();
    new APIFeatures(f.q, { page: 'abc', limit: '0' }, opts).paginate();
    assert.deepEqual([f.calls.skip[0], f.calls.limit[0]], [0, 12]);
  });
});

describe('escape helpers', () => {
  it('escapeRegex neutralises every special character and caps length', () => {
    assert.equal(new RegExp(escapeRegex('a.b*c?')).test('a.b*c?'), true);
    assert.equal(new RegExp(escapeRegex('a.b')).test('axb'), false);
    assert.ok(escapeRegex('x'.repeat(500)).length <= 100);
  });

  it('escapeHtml stops markup injection', () => {
    assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml("O'Brien & Co"), 'O&#39;Brien &amp; Co');
  });
});
