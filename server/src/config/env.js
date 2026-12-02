const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const requiredVars = ['MONGODB_URI', 'JWT_SECRET'];

const missingVars = requiredVars.filter((key) => !process.env[key]);
if (missingVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVars.join(', ')}\n` +
      'Copy .env.example to .env and fill in the values.'
  );
}

if (
  process.env.NODE_ENV === 'production' &&
  (process.env.JWT_SECRET.length < 32 || /your_|secret_key|changeme/i.test(process.env.JWT_SECRET))
) {
  throw new Error('JWT_SECRET is too weak for production. Use at least 32 random characters.');
}

const nodeEnv = process.env.NODE_ENV || 'development';

// Login cookie SameSite policy.
//   strict (production default) – safest; needs the site and the API on the same "site"
//                                  (e.g. www.example.com + api.example.com).
//   lax    (development default) – also fine for the Google sign-in redirect.
//   none                         – ONLY if the website and the API are on different domains; forces Secure.
const requestedSameSite = (process.env.COOKIE_SAMESITE || '').trim().toLowerCase();
if (requestedSameSite && !['strict', 'lax', 'none'].includes(requestedSameSite)) {
  throw new Error('COOKIE_SAMESITE must be "strict", "lax" or "none".');
}

module.exports = {
  nodeEnv,
  cookieSameSite: requestedSameSite || (nodeEnv === 'production' ? 'strict' : 'lax'),
  port: parseInt(process.env.PORT, 10) || 5000,

  mongodbUri: process.env.MONGODB_URI,

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtCookieExpiresIn: parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10) || 7,

  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,

  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,

  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT, 10) || 587,
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  // Must be an address on a domain you control. This placeholder is never a real mailbox.
  emailFrom: process.env.EMAIL_FROM || 'noreply@example.com',

  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
