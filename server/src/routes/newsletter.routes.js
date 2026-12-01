const router = require('express').Router();
const newsletterController = require('../controllers/newsletter.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

router.post(
  '/subscribe',
  [body('email').isEmail().withMessage('Valid email is required').normalizeEmail()],
  validate,
  newsletterController.subscribe
);

router.get('/subscribers', protect, admin, newsletterController.getSubscribers);
router.delete('/subscribers/:id', protect, admin, newsletterController.deleteSubscriber);

module.exports = router;
