const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { photosFirst } = require('../src/utils/homeProducts');

const p = (name, photos = 0) => ({ name, images: Array.from({ length: photos }, () => ({ url: 'x' })) });

describe('home page product order', () => {
  it('puts products with a photo first and keeps the original order inside each group', () => {
    const list = [p('featured-nophoto'), p('new-photo', 1), p('featured-photo', 2), p('old-nophoto')];
    assert.deepEqual(photosFirst(list, 10).map((x) => x.name), ['new-photo', 'featured-photo', 'featured-nophoto', 'old-nophoto']);
  });

  it('returns only as many as asked for', () => {
    const list = [p('a', 1), p('b', 1), p('c', 1)];
    assert.equal(photosFirst(list, 2).length, 2);
    assert.deepEqual(photosFirst([], 8), []);
  });

  it('treats a missing images field as no photo', () => {
    assert.deepEqual(photosFirst([{ name: 'x' }, p('y', 1)], 2).map((x) => x.name), ['y', 'x']);
  });
});
