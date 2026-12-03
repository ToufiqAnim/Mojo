const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { checkEnv, summarise } = require('../scripts/lib/envCheck');

const good = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://user:pw@cluster0.abc.mongodb.net/mojo?retryWrites=true',
  JWT_SECRET: 'a'.repeat(10) + 'f3b9c1d47e2a85b6c0d1e2f3a4b5c6d7e8f9a0b1',
  CLIENT_URL: 'https://www.mojofoods.ca',
  CLOUDINARY_CLOUD_NAME: 'x', CLOUDINARY_API_KEY: 'y', CLOUDINARY_API_SECRET: 'z',
  SMTP_HOST: 'smtp.brevo.com', SMTP_USER: 'u', SMTP_PASS: 'p',
  EMAIL_FROM: 'Mojo <noreply@mojofoods.ca>',
};
const problems = (vars) => checkEnv(vars).filter((r) => r.level === 'fail').map((r) => r.name);
const warnings = (vars) => checkEnv(vars).filter((r) => r.level === 'warn').map((r) => r.name);

describe('production environment check', () => {
  it('passes a complete production setup with no problems or warnings', () => {
    assert.deepEqual(summarise(checkEnv(good)), { fail: 0, warn: 0, ok: summarise(checkEnv(good)).ok });
  });

  it('fails a development-style setup', () => {
    const dev = { ...good, NODE_ENV: 'development', MONGODB_URI: 'mongodb://localhost:27017/mojo', CLIENT_URL: 'http://localhost:5173', JWT_SECRET: 'replace_with_a_long_random_string' };
    assert.deepEqual(problems(dev).sort(), ['CLIENT_URL', 'JWT_SECRET', 'MONGODB_URI', 'NODE_ENV'].sort());
  });

  it('requires https for the frontend URL and warns about a trailing slash', () => {
    assert.deepEqual(problems({ ...good, CLIENT_URL: 'http://www.mojofoods.ca' }), ['CLIENT_URL']);
    assert.deepEqual(warnings({ ...good, CLIENT_URL: 'https://www.mojofoods.ca/' }), ['CLIENT_URL']);
  });

  it('warns when the database name is missing or "test"', () => {
    assert.deepEqual(warnings({ ...good, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/?retryWrites=true' }), ['MONGODB_URI']);
    assert.deepEqual(warnings({ ...good, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/test' }), ['MONGODB_URI']);
  });

  it('warns about missing email, Cloudinary and placeholder sender, without failing', () => {
    const bare = { ...good, SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '', CLOUDINARY_API_KEY: '', EMAIL_FROM: 'noreply@example.com' };
    assert.deepEqual(problems(bare), []);
    assert.deepEqual(warnings(bare).sort(), ['Cloudinary', 'EMAIL_FROM', 'SMTP'].sort());
  });

  it('flags a Mailtrap host, an invalid sender and half-configured Google sign-in', () => {
    assert.deepEqual(warnings({ ...good, SMTP_HOST: 'sandbox.smtp.mailtrap.io' }), ['SMTP_HOST']);
    assert.deepEqual(problems({ ...good, EMAIL_FROM: 'not-an-email' }), ['EMAIL_FROM']);
    assert.deepEqual(warnings({ ...good, GOOGLE_CLIENT_ID: 'abc' }), ['Google sign-in']);
  });

  it('accepts COOKIE_SAMESITE=none with a warning and rejects unknown values', () => {
    assert.deepEqual(warnings({ ...good, COOKIE_SAMESITE: 'none' }), ['COOKIE_SAMESITE']);
    assert.deepEqual(problems({ ...good, COOKIE_SAMESITE: 'maybe' }), ['COOKIE_SAMESITE']);
  });
});
