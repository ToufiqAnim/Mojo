/**
 * Pre-launch check of the backend environment variables (CommonJS, no side effects).
 * `checkEnv(vars)` returns a list of { level: 'ok' | 'warn' | 'fail', name, message }.
 *   fail = the live site would be broken or unsafe;  warn = works, but something is missing or unusual.
 */
const validator = require('validator');

const PLACEHOLDER = /your_|secret_key|changeme|replace_with|example/i;
const isLocalHost = (host) => /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(host);

const checkEnv = (vars) => {
  const results = [];
  const add = (level, name, message) => results.push({ level, name, message });
  const get = (key) => (vars[key] === undefined ? '' : String(vars[key]).trim());

  // NODE_ENV
  if (get('NODE_ENV') === 'production') add('ok', 'NODE_ENV', 'production');
  else add('fail', 'NODE_ENV', 'must be "production" on the live server (secure cookies, trust proxy and strict limits depend on it)');

  // MongoDB
  const mongo = get('MONGODB_URI');
  if (!mongo) {
    add('fail', 'MONGODB_URI', 'is not set');
  } else {
    let url;
    try {
      url = new URL(mongo);
    } catch {
      add('fail', 'MONGODB_URI', 'is not a valid connection string');
    }
    if (url) {
      const host = url.hostname;
      const dbName = decodeURIComponent(url.pathname.replace('/', ''));
      if (isLocalHost(host)) add('fail', 'MONGODB_URI', `points at ${host}; use your hosted database (Atlas)`);
      else add('ok', 'MONGODB_URI', `server ${host}`);
      if (!dbName || dbName === 'test') {
        add('warn', 'MONGODB_URI', `database name is "${dbName || '(none)'}", which falls back to MongoDB's default "test" database; add a name, e.g. .../mojo?retryWrites=true`);
      } else {
        add('ok', 'MONGODB_URI database', `"${dbName}"`);
      }
    }
  }

  // JWT
  const jwt = get('JWT_SECRET');
  if (!jwt) add('fail', 'JWT_SECRET', 'is not set');
  else if (jwt.length < 32 || PLACEHOLDER.test(jwt)) add('fail', 'JWT_SECRET', 'is too short or looks like a placeholder (need 32+ random characters)');
  else add('ok', 'JWT_SECRET', `${jwt.length} characters`);

  // Frontend URL
  const clientUrl = get('CLIENT_URL');
  if (!clientUrl) {
    add('fail', 'CLIENT_URL', 'is not set (CORS, password-reset links and Google sign-in need it)');
  } else {
    let url;
    try {
      url = new URL(clientUrl);
    } catch {
      add('fail', 'CLIENT_URL', 'is not a valid URL');
    }
    if (url) {
      if (isLocalHost(url.hostname)) add('fail', 'CLIENT_URL', 'still points at localhost');
      else if (url.protocol !== 'https:') add('fail', 'CLIENT_URL', 'must start with https://');
      else add('ok', 'CLIENT_URL', clientUrl);
      if (/\/$/.test(clientUrl)) add('warn', 'CLIENT_URL', 'has a trailing slash; remove it so it matches the browser origin exactly');
    }
  }

  // Cookie policy
  const sameSite = get('COOKIE_SAMESITE').toLowerCase();
  if (sameSite && !['strict', 'lax', 'none'].includes(sameSite)) add('fail', 'COOKIE_SAMESITE', 'must be strict, lax or none');
  else if (sameSite === 'none') add('warn', 'COOKIE_SAMESITE', 'none is needed only while the site and API are on different domains; once both share a domain (www + api) remove it for the safer default (strict)');
  else add('ok', 'COOKIE_SAMESITE', sameSite || 'strict (default in production)');

  // Photos
  const cloud = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const cloudMissing = cloud.filter((k) => !get(k));
  if (cloudMissing.length === 0) add('ok', 'Cloudinary', 'all three values set');
  else add('warn', 'Cloudinary', `missing ${cloudMissing.join(', ')}: product photo uploads will not work`);

  // Email
  const smtp = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];
  const smtpMissing = smtp.filter((k) => !get(k));
  if (smtpMissing.length) {
    add('warn', 'SMTP', `missing ${smtpMissing.join(', ')}: password-reset and new-inquiry alert emails will NOT be sent`);
  } else if (/mailtrap/i.test(get('SMTP_HOST'))) {
    add('warn', 'SMTP_HOST', 'is a Mailtrap test inbox; real recipients will not receive anything. Use a real provider (Brevo, Resend, ...)');
  } else {
    add('ok', 'SMTP', get('SMTP_HOST'));
  }
  const from = get('EMAIL_FROM');
  if (!from) add('warn', 'EMAIL_FROM', 'is not set (falls back to noreply@example.com)');
  else if (!validator.isEmail(from.replace(/^.*<(.+)>$/, '$1'))) add('fail', 'EMAIL_FROM', `"${from}" is not a valid email address`);
  else if (/@example\.(com|org|net)$/i.test(from)) add('warn', 'EMAIL_FROM', 'is still a placeholder on example.com; use an address on a domain you own');
  else add('ok', 'EMAIL_FROM', from);

  // Google sign-in (optional)
  const gId = get('GOOGLE_CLIENT_ID');
  const gSecret = get('GOOGLE_CLIENT_SECRET');
  if (gId && gSecret) add('ok', 'Google sign-in', 'configured');
  else if (gId || gSecret) add('warn', 'Google sign-in', 'only one of GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET is set, so it stays off');
  else add('ok', 'Google sign-in', 'not configured (optional)');

  return results;
};

const summarise = (results) => ({
  fail: results.filter((r) => r.level === 'fail').length,
  warn: results.filter((r) => r.level === 'warn').length,
  ok: results.filter((r) => r.level === 'ok').length,
});

module.exports = { checkEnv, summarise };
