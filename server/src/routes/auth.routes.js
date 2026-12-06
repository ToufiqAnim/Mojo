const router = require('express').Router();
const passport = require('passport');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter, loginAccountLimiter, forgotPasswordLimiter } = require('../middleware/rateLimiter');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
} = require('../validators/auth.validator');

// Apply stricter rate limiting to specific sensitive auth routes
// (We do not apply this globally to avoid rate limiting /me which is called frequently)

router.post('/register', authLimiter, registerValidator, validate, authController.register);
router.post('/login', loginAccountLimiter, authLimiter, loginValidator, validate, authController.login);
router.post('/logout', authController.logout);
router.get('/me', protect, authController.getMe);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  authLimiter,
  forgotPasswordValidator,
  validate,
  authController.forgotPassword
);
router.post(
  '/reset-password/:token',
  authLimiter,
  resetPasswordValidator,
  validate,
  authController.resetPassword
);

// Google OAuth (only available when credentials are configured)
const googleEnabled = (req, res, next) => {
  if (!passport._strategy('google')) {
    throw AppError.badRequest('Google Sign-In is not configured');
  }
  next();
};

// Which sign-in options are switched on (so the login page only shows what works)
router.get('/providers', (req, res) => {
  res.json({ success: true, data: { google: Boolean(passport._strategy('google')) } });
});

router.get(
  '/google',
  googleEnabled,
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get(
  '/google/callback',
  googleEnabled,
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${env.clientUrl}/login?error=google_auth_failed`,
  }),
  authController.googleCallback
);

module.exports = router;
