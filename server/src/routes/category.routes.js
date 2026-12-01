const router = require('express').Router();
const categoryController = require('../controllers/category.controller');
const { protect, optionalAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', optionalAuth, categoryController.getAllCategories);
router.get('/:slug', categoryController.getCategoryBySlug);

// Admin routes
router.post('/', protect, admin, categoryController.createCategory);
router.put('/:id', protect, admin, categoryController.updateCategory);
router.delete('/:id', protect, admin, categoryController.deleteCategory);

module.exports = router;
