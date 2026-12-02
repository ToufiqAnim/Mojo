const router = require('express').Router();
const pageController = require('../controllers/page.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');

// Public routes
router.get('/', pageController.getPublishedPages);

// Admin routes (must be before /:slug)
router.get('/admin/all', protect, admin, pageController.getAllPages);
router.get('/admin/:id', protect, admin, pageController.getPageByIdAdmin);
router.post('/', protect, admin, pageController.createPage);
router.put('/:id', protect, admin, pageController.updatePage);
router.delete('/:id', protect, admin, pageController.deletePage);

router.get('/:slug', pageController.getPageBySlug);

module.exports = router;
