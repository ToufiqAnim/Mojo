const asyncHandler = require('../middleware/asyncHandler');
const authService = require('../services/auth.service');
const generateToken = require('../utils/generateToken');
const { signToken, setTokenCookie, cookieBase } = generateToken;
const env = require('../config/env');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await authService.register({ name, email, password });
  generateToken(user, 201, res, 'Registration successful');
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await authService.login({ email, password });
  generateToken(user, 200, res, 'Login successful');
});

exports.logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', cookieBase);

  res.json({ success: true, message: 'Logged out successfully' });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  res.json({
    success: true,
    message: 'If an account exists with that email, a reset link has been sent.',
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await authService.resetPassword(
    req.params.token,
    req.body.password
  );
  generateToken(user, 200, res, 'Password reset successful');
});

exports.googleCallback = asyncHandler(async (req, res) => {
  // Browser redirect flow: set the cookie, then send the user back to the client app
  setTokenCookie(res, signToken(req.user)).redirect(`${env.clientUrl}/`);
});
