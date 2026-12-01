const slugifyLib = require('slugify');

/**
 * Generate a URL-safe slug from a string.
 */
const createSlug = (text) =>
  slugifyLib(text, {
    lower: true,
    strict: true,
    trim: true,
  });

module.exports = createSlug;
