const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('./asyncHandler');
const env = require('../config/env');

/** True if the token was issued before the user's password last changed. */
const tokenPredatesPasswordChange = (decoded, user) =>
  Boolean(user.passwordChangedAt) &&
  decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000);

/**
 * Protect routes — verifies JWT from cookie or Authorization header.
 * Attaches req.user with the authenticated user document.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // 1. Check cookie first (preferred), then Authorization header
  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw AppError.unauthorized('Please log in to access this resource');
  }

  // 2. Verify token
  const decoded = jwt.verify(token, env.jwtSecret);

  // 3. Check if user still exists
  const user = await User.findById(decoded.id);
  if (!user) {
    throw AppError.unauthorized('User belonging to this token no longer exists');
  }

  // 3b. Reject tokens issued before the last password change
  if (tokenPredatesPasswordChange(decoded, user)) {
    throw AppError.unauthorized('Your password was changed. Please log in again.');
  }

  req.user = user;
  next();
});

/**
 * Optional auth — same as protect but doesn't throw if no token.
 * Useful for routes that behave differently for logged-in users.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user && !tokenPredatesPasswordChange(decoded, user)) req.user = user;
    } catch {
      // Token invalid — continue as unauthenticated
    }
  }

  next();
});

module.exports = { protect, optionalAuth };
