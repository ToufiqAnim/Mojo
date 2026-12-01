const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Middleware to check express-validator results.
 * Place after validation chain in route definitions.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    throw AppError.validationError(messages.join('. '));
  }
  next();
};

module.exports = validate;
