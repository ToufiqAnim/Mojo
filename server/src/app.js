const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const AppError = require('./utils/AppError');
const passport = require('./config/passport');

const app = express();

// Behind a reverse proxy (Heroku/Render/nginx) so rate limiting & secure cookies work
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

// ─── Security ────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Stripe webhook needs raw body (must be before express.json) ──
app.use(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' })
);

// ─── Body Parsing ────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(passport.initialize());

// ─── Logging ─────────────────────────────────────────────────
if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ─── Rate Limiting ───────────────────────────────────────────
// Stripe webhooks must never be rate limited
app.use('/api', (req, res, next) =>
  req.path === '/payments/webhook' ? next() : apiLimiter(req, res, next)
);

// ─── Health Check ────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'MOJO API is running',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ──────────────────────────────────────────────
const routes = require('./routes');
app.use('/api', routes);

// ─── 404 Handler ─────────────────────────────────────────────
app.all('*path', (req, res, next) => {
  next(AppError.notFound(`Route ${req.originalUrl}`));
});

// ─── Global Error Handler ────────────────────────────────────
app.use(errorHandler);

module.exports = app;
