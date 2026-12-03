/**
 * Send one real test email to check that your SMTP settings work.
 *
 *   npm run email:test -- you@yourdomain.com
 *
 * It logs in to the SMTP server first (so a wrong password is reported clearly), then sends a short
 * message using EMAIL_FROM as the sender. Secrets are never printed.
 */
const env = require('../src/config/env');
const emailService = require('../src/services/email.service');

const to = process.argv.slice(2).find((a) => !a.startsWith('--'));

const hint = (message) => {
  if (/unauthori[sz]ed ip|525|ip address/i.test(message)) return 'The provider is blocking this computer\'s IP address (your login is fine). In Brevo: Settings → Security → Authorised IPs → deactivate the blocking. Do not just add your IP: your IP and your host\'s IPs change.';
  if (/535|auth|credentials|invalid login/i.test(message)) return 'The username or password was rejected. Check SMTP_USER and SMTP_PASS (use the SMTP key your provider gave you, not your account password).';
  if (/ENOTFOUND|EAI_AGAIN/i.test(message)) return 'The SMTP host name was not found. Check SMTP_HOST for typos.';
  if (/ETIMEDOUT|ECONNREFUSED|timeout/i.test(message)) return 'Could not reach the SMTP server. Check SMTP_HOST and SMTP_PORT (587 is the usual one) and that your network allows it.';
  if (/sender|from|not verified|not allowed|domain/i.test(message)) return 'The provider does not accept this sender. Verify EMAIL_FROM (or its domain) in your provider\'s dashboard first.';
  return null;
};

(async () => {
  if (!to) throw new Error('Tell me where to send it:  npm run email:test -- you@yourdomain.com');

  console.log(`SMTP host: ${env.smtpHost || '(not set)'}  port: ${env.smtpPort}  user: ${env.smtpUser ? 'set' : '(not set)'}`);
  console.log(`From:      ${env.emailFrom}`);
  console.log(`To:        ${to}\n`);

  await emailService.verifyConnection();
  console.log('✅ Logged in to the SMTP server');

  await emailService.sendEmail({
    to,
    subject: 'Mojo test email',
    text: 'If you can read this, the Mojo website can send email.',
    html: '<p>If you can read this, the <strong>Mojo</strong> website can send email.</p>',
  });
  console.log('✅ Test email handed to the provider. Check the inbox (and the spam folder) of that address.');
})().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  const tip = hint(err.message);
  if (tip) console.error(`   ${tip}`);
  process.exitCode = 1;
});
