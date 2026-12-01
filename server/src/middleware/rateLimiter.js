const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const { normalizeEmail } = require('validator');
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

/**
 * Key requests by the target ACCOUNT (not the visitor's IP), so an attacker using many
 * IPs still can't keep guessing one account's password. Uses the same normalisation as
 * the validators, so a.b@gmail.com and ab@gmail.com count as one account.
 */
const accountKey = (req) => {
  const raw = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const email = raw && (normalizeEmail(raw) || raw.toLowerCase());
  return email ? `acct:${email}` : ipKeyGenerator(req.ip);
};

/** Wrong-password attempts per account: 5 / 15 min in production (successful logins don't count). */
const loginAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 20 : 5,
  skipSuccessfulRequests: true,
  keyGenerator: accountKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many failed attempts for this account. Please try again in 15 minutes or reset your password.',
    },
  },
});

/** Password-reset emails per account: 3 / hour, so nobody can flood an inbox. */
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: isDev ? 20 : 3,
  keyGenerator: accountKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many reset requests for this account. Please try again later.',
    },
  },
});

module.exports = { apiLimiter, authLimiter, loginAccountLimiter, forgotPasswordLimiter };
