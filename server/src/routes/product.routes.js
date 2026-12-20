const router = require('express').Router();
const productController = require('../controllers/product.controller');
const { protect, optionalAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const {
  createProductValidator,
  updateProductValidator,
  deleteImageValidator,
} = require('../validators/product.validator');

// Public routes
router.get('/', productController.getProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/home-selection', productController.getHomeProducts);

// Admin: get all products including inactive (must be before /:slug)
router.get('/admin/all', protect, admin, productController.getAllProductsAdmin);

router.get('/admin/:id', protect, admin, productController.getProductByIdAdmin);

router.get('/:slug', optionalAuth, productController.getProductBySlug);
router.get('/:id/related', productController.getRelatedProducts);

// Admin routes
router.post(
  '/',
  protect,
  admin,
  createProductValidator,
  validate,
  productController.createProduct
);

router.put(
  '/:id',
  protect,
  admin,
  updateProductValidator,
  validate,
  productController.updateProduct
);
router.delete('/:id', protect, admin, productController.deleteProduct);

router.post(
  '/:id/images',
  protect,
  admin,
  upload.array('images', 5),
  productController.uploadImages
);

router.delete(
  '/:id/images/:imageId',
  protect,
  admin,
  deleteImageValidator,
  validate,
  productController.deleteImage
);

module.exports = router;
