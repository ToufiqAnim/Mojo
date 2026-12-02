const AppError = require('../utils/AppError');
const env = require('../config/env');

const handleCastError = (err) =>
  AppError.badRequest(`Invalid ${err.path}: ${err.value}`);

const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue || {})[0] || 'field';
  return AppError.conflict(
    `Duplicate value for '${field}'. Please use another value.`
  );
};

const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return AppError.validationError(`Validation failed: ${messages.join('. ')}`);
};

const handleJWTError = () =>
  AppError.unauthorized('Invalid token. Please log in again.');

const handleJWTExpiredError = () =>
  AppError.unauthorized('Token has expired. Please log in again.');

const handleMulterError = (err) =>
  AppError.badRequest(
    err.code === 'LIMIT_FILE_SIZE'
      ? 'Image is too large (max 5MB)'
      : `Upload error: ${err.message}`
  );

/**
 * Normalise known library errors into AppErrors (in every environment,
 * so dev and prod return the same status codes).
 */
const normalizeError = (err) => {
  if (err.isOperational) return err;
  if (err.name === 'CastError') return handleCastError(err);
  if (err.code === 11000) return handleDuplicateKeyError(err);
  if (err.name === 'ValidationError') return handleValidationError(err);
  if (err.name === 'JsonWebTokenError') return handleJWTError();
  if (err.name === 'TokenExpiredError') return handleJWTExpiredError();
  if (err.name === 'MulterError') return handleMulterError(err);
  if (err.type === 'entity.parse.failed') {
    return AppError.badRequest('Malformed JSON in request body');
  }
  if (err.type === 'entity.too.large') {
    return new AppError('Request body too large', 413, 'PAYLOAD_TOO_LARGE');
  }
  return err;
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const error = normalizeError(err);
  const statusCode = error.statusCode || 500;
  const isOperational = error.isOperational === true;

  if (!isOperational) console.error('UNEXPECTED ERROR:', err);

  const body = {
    success: false,
    error: {
      code: error.errorCode || 'INTERNAL_ERROR',
      message:
        isOperational || env.nodeEnv === 'development'
          ? error.message
          : 'Something went wrong',
    },
  };
  if (env.nodeEnv === 'development') body.error.stack = err.stack;

  res.status(statusCode).json(body);
};

module.exports = errorHandler;
