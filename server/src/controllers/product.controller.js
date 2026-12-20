const asyncHandler = require('../middleware/asyncHandler');
const productService = require('../services/product.service');

exports.getProducts = asyncHandler(async (req, res) => {
  const result = await productService.getProducts(req.query);
  res.json({ success: true, ...result });
});

exports.getProductBySlug = asyncHandler(async (req, res) => {
  // Admins also get the SKU and HS code, so this answer differs by who asks: never let a shared cache reuse it
  const isAdmin = req.user?.role === 'admin';
  res.set({ 'Cache-Control': 'private, no-cache', Vary: 'Cookie, Authorization' });
  const product = await productService.getProductBySlug(req.params.slug, { isAdmin });
  res.json({ success: true, data: { product } });
});

// Admin: full product (including prices and inactive items) by id
exports.getProductByIdAdmin = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  res.json({ success: true, data: { product } });
});

exports.getFeaturedProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const products = await productService.getFeaturedProducts(limit);
  res.json({ success: true, data: { products } });
});

exports.getHomeProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const products = await productService.getHomeProducts(limit);
  res.json({ success: true, data: { products } });
});

exports.getRelatedProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 4));
  const products = await productService.getRelatedProducts(req.params.id, limit);
  res.json({ success: true, data: { products } });
});

exports.createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({
    success: true,
    data: { product },
    message: 'Product created',
  });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({ success: true, data: { product }, message: 'Product updated' });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.json({ success: true, message: 'Product deleted' });
});

exports.uploadImages = asyncHandler(async (req, res) => {
  const product = await productService.addProductImages(
    req.params.id,
    req.files
  );
  res.json({
    success: true,
    data: { product },
    message: 'Images uploaded',
  });
});

exports.deleteImage = asyncHandler(async (req, res) => {
  const product = await productService.deleteProductImage(req.params.id, req.params.imageId);
  res.json({ success: true, data: { product }, message: 'Image deleted' });
});

// Admin
exports.getAllProductsAdmin = asyncHandler(async (req, res) => {
  const result = await productService.getAllProductsAdmin(req.query);
  res.json({ success: true, ...result });
});
