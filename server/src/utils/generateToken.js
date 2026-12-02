const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Generate a JWT token for a user and set it as an httpOnly cookie.
 */
const cookieBase = {
  httpOnly: true,
  // SameSite=None is only accepted by browsers together with Secure
  secure: env.nodeEnv === 'production' || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
};

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const setTokenCookie = (res, token) =>
  res.cookie('token', token, {
    ...cookieBase,
    expires: new Date(
      Date.now() + env.jwtCookieExpiresIn * 24 * 60 * 60 * 1000
    ),
  });

const generateToken = (user, statusCode, res, message = 'Success') => {
  const token = signToken(user);

  // Remove sensitive fields from user object
  const userResponse = user.toObject ? user.toObject() : { ...user };
  delete userResponse.password;
  delete userResponse.__v;
  delete userResponse.passwordChangedAt;
  delete userResponse.passwordResetToken;
  delete userResponse.passwordResetExpires;

  setTokenCookie(res.status(statusCode), token).json({
    success: true,
    message,
    data: {
      user: userResponse,
    },
  });
};

module.exports = generateToken;
module.exports.signToken = signToken;
module.exports.setTokenCookie = setTokenCookie;
module.exports.cookieBase = cookieBase;
