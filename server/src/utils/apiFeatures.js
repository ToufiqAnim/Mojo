const escapeRegex = require('./escapeRegex');

const OPERATORS = ['gte', 'gt', 'lte', 'lt', 'in'];

/**
 * Utility to build filter, sort, select, and pagination
 * from query parameters. Chainable.
 *
 * Only whitelisted fields can be filtered on, and only whitelisted
 * operators are accepted — this blocks NoSQL operator injection and
 * stops clients overriding server-side constraints such as `isActive`.
 */
class APIFeatures {
  constructor(query, queryStr, options = {}) {
    this.query = query;
    this.queryStr = queryStr || {};
    this.filterableFields = options.filterableFields || [];
    this.sortableFields = options.sortableFields || [];
    this.selectableFields = options.selectableFields || null;
    this.defaultSelect = options.defaultSelect || '-__v';
  }

  filter() {
    const filter = {};

    for (const field of this.filterableFields) {
      const raw = this.queryStr[field];
      if (raw === undefined) continue;

      if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
        // e.g. price[gte]=10
        const ops = {};
        for (const op of OPERATORS) {
          if (raw[op] === undefined) continue;
          if (op === 'in') {
            const list = Array.isArray(raw[op]) ? raw[op] : String(raw[op]).split(',');
            ops.$in = list.map(String);
          } else if (typeof raw[op] === 'string') {
            ops[`$${op}`] = raw[op];
          }
        }
        if (Object.keys(ops).length) filter[field] = ops;
      } else if (typeof raw === 'string') {
        filter[field] = raw;
      }
    }

    this.query = this.query.find(filter);
    return this;
  }

  search(fields = ['name']) {
    if (typeof this.queryStr.search === 'string' && this.queryStr.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(this.queryStr.search.trim()), 'i');
      this.query = this.query.find({
        $or: fields.map((field) => ({ [field]: searchRegex })),
      });
    }
    return this;
  }

  sort() {
    const requested =
      typeof this.queryStr.sort === 'string'
        ? this.queryStr.sort
            .split(',')
            .filter((f) => this.sortableFields.includes(f.replace(/^-/, '')))
        : [];

    this.query = this.query.sort(requested.length ? requested.join(' ') : '-createdAt');
    return this;
  }

  limitFields() {
    if (typeof this.queryStr.fields === 'string' && this.selectableFields) {
      const fields = this.queryStr.fields
        .split(',')
        .filter((f) => this.selectableFields.includes(f));
      if (fields.length) {
        this.query = this.query.select(fields.join(' '));
        return this;
      }
    }
    this.query = this.query.select(this.defaultSelect);
    return this;
  }

  paginate() {
    const page = Math.max(1, parseInt(this.queryStr.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(this.queryStr.limit, 10) || 12));
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    this.page = page;
    this.limit = limit;
    return this;
  }
}

module.exports = APIFeatures;
