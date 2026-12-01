const router = require('express').Router();
const reviewController = require('../controllers/review.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/product/:productId', reviewController.getProductReviews);
router.get('/pending', protect, admin, reviewController.getPendingReviews);
router.put('/:id/approve', protect, admin, reviewController.approveReview);
router.post('/', protect, reviewController.createReview);
router.put('/:id', protect, reviewController.updateReview);
router.delete('/:id', protect, reviewController.deleteReview);

module.exports = router;
