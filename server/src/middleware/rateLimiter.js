const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const isDev = env.nodeEnv === 'development';

/**
 * General API rate limiter.
 * 300 requests per 15 minutes per IP in production; disabled in development
 * (hot reloads and React StrictMode make many repeat requests).
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  skip: () => isDev,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later.',
    },
  },
});

/**
 * Stricter limiter for auth routes (brute-force protection).
 * Only FAILED attempts count: 10 per 15 minutes per IP in production,
 * 100 in development. Successful logins never consume the budget.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 100 : 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many failed attempts, please try again in 15 minutes.',
    },
  },
});

module.exports = { apiLimiter, authLimiter };
