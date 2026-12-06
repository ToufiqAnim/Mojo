/**
 * Order the candidates for the home page grid: products with a photo come first, the rest after them.
 * The incoming order is kept inside each group (featured first, then newest), and only `limit` are returned.
 */
const photosFirst = (products, limit) => {
  const hasPhoto = (p) => (p.images?.length || 0) > 0;
  return [...products.filter(hasPhoto), ...products.filter((p) => !hasPhoto(p))].slice(0, limit);
};

module.exports = { photosFirst };
