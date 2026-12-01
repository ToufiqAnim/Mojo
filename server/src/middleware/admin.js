const AppError = require('../utils/AppError');

/**
 * Restrict access to admin users only.
 * Must be used AFTER the protect middleware.
 */
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  throw AppError.forbidden('Admin access required');
};

module.exports = admin;
