const router = require('express').Router();
const newsletterController = require('../controllers/newsletter.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

router.post(
  '/subscribe',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('consent')
      .custom((v) => v === true || v === 'true')
      .withMessage('Please tick the box to agree to receive our emails'),
  ],
  validate,
  newsletterController.subscribe
);

router.post('/unsubscribe', newsletterController.unsubscribe);

router.get('/subscribers', protect, admin, newsletterController.getSubscribers);
router.delete('/subscribers/:id', protect, admin, newsletterController.deleteSubscriber);

module.exports = router;
