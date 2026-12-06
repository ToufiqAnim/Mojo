const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const controller = require('../controllers/inquiry.controller');
const { protect, optionalAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const env = require('../config/env');

// Public endpoint — limit spam
const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Production: 20 per 15 min per IP. Relaxed in development like the other limiters.
  limit: env.nodeEnv === 'development' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many inquiries, please try again later.' },
  },
});

router.post('/', inquiryLimiter, optionalAuth, controller.createInquiry);

router.get('/mine', protect, controller.getMyInquiries);
router.get('/new-count', protect, admin, controller.getNewInquiryCount);
router.get('/stats', protect, admin, controller.getInquiryStats);
router.get('/', protect, admin, controller.getInquiries);
router.get('/:id/stock-preview', protect, admin, controller.getStockPreview);
router.put('/:id', protect, admin, controller.updateInquiry);
router.delete('/:id', protect, admin, controller.deleteInquiry);

module.exports = router;
