/**
 * Escape user input so it can be safely used inside a RegExp
 * (prevents regex injection / ReDoS).
 */
const escapeRegex = (text) =>
  String(text).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;
