const router = require('express').Router();
const newsletterController = require('../controllers/newsletter.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

// Signup is switched off until a newsletter can actually be sent (set NEWSLETTER_SIGNUP_ENABLED=true to open it).
// Read at request time so it can be changed without touching the code. Unsubscribing always works.
const signupOpen = (req, res, next) => {
  if (process.env.NEWSLETTER_SIGNUP_ENABLED === 'true') return next();
  res.status(404).json({ success: false, message: 'Newsletter signup is not open at the moment' });
};

router.post(
  '/subscribe',
  signupOpen,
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
