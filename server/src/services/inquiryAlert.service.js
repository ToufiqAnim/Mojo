const SiteSettings = require('../models/SiteSettings');
const emailService = require('./email.service');
const env = require('../config/env');
const escapeHtml = require('../utils/escapeHtml');

const MAX_RECIPIENTS = 5;

/** "a@x.com, b@y.com" -> ['a@x.com', 'b@y.com'] (at most 5, blanks removed) */
const parseRecipients = (value) =>
  String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_RECIPIENTS);

/** Digits only, or null if it can't be a phone number (used for the one-tap WhatsApp link) */
const phoneDigits = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? digits : null;
};

// No line breaks in anything that goes into the subject header
const oneLine = (value) => String(value || '').replace(/[\r\n]+/g, ' ').trim();

/**
 * Email the shop owner when a new inquiry arrives.
 * Recipients come from Admin → Settings ("Email for new-inquiry alerts").
 * Does nothing if no address is set. Callers should not wait for it or let its errors escape.
 */
const notifyNewInquiry = async (inquiry) => {
  const settings = await SiteSettings.getSettings();
  const to = parseRecipients(settings.inquiryAlertEmail);
  if (to.length === 0) return;

  const { reference, buyer = {}, items = [], notes } = inquiry;
  const totalCartons = items.reduce((sum, i) => sum + i.cartons, 0);
  const adminUrl = `${env.clientUrl}/admin/inquiries`;
  const digits = phoneDigits(buyer.phone);
  const waUrl = digits ? `https://wa.me/${digits}` : null;

  const who = buyer.company ? `${oneLine(buyer.name)} (${oneLine(buyer.company)})` : oneLine(buyer.name);
  const subject = `New inquiry ${reference} — ${who}`;

  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(i.name)}${i.packSize ? ` <span style="color:#888;">(${escapeHtml(i.packSize)})</span>` : ''}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap;"><strong>${i.cartons}</strong> carton${i.cartons > 1 ? 's' : ''}</td>
      </tr>`
    )
    .join('');

  const detail = (label, value) =>
    value ? `<tr><td style="padding:3px 12px 3px 0;color:#888;">${label}</td><td style="padding:3px 0;">${escapeHtml(value)}</td></tr>` : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#C42128;margin-bottom:4px;">New inquiry ${escapeHtml(reference)}</h2>
      <p style="margin-top:0;color:#666;">${items.length} product${items.length > 1 ? 's' : ''}, ${totalCartons} carton${totalCartons > 1 ? 's' : ''} in total</p>

      <table style="border-collapse:collapse;width:100%;margin:16px 0;">${rows}</table>

      <table style="border-collapse:collapse;margin:16px 0;">
        ${detail('Name', buyer.name)}
        ${detail('Company', buyer.company)}
        ${detail('Phone', buyer.phone)}
        ${detail('Email', buyer.email)}
        ${detail('City', buyer.city)}
      </table>

      ${notes ? `<p style="background:#f8f8f8;padding:12px;border-radius:6px;"><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ''}

      <p style="margin:24px 0;">
        ${waUrl ? `<a href="${waUrl}" style="background:#25D366;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;margin-right:8px;">Reply on WhatsApp</a>` : ''}
        <a href="${adminUrl}" style="background:#C42128;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">Open in admin</a>
      </p>
      <p style="color:#999;font-size:12px;">You receive this because your address is set for new-inquiry alerts in Admin → Settings.</p>
    </div>`;

  const text = [
    `New inquiry ${reference}`,
    ...items.map((i) => `- ${i.name}: ${i.cartons} carton${i.cartons > 1 ? 's' : ''}`),
    '',
    `Name: ${oneLine(buyer.name)}`,
    buyer.company ? `Company: ${oneLine(buyer.company)}` : null,
    buyer.phone ? `Phone: ${oneLine(buyer.phone)}` : null,
    buyer.email ? `Email: ${oneLine(buyer.email)}` : null,
    buyer.city ? `City: ${oneLine(buyer.city)}` : null,
    notes ? `Notes: ${notes}` : null,
    '',
    waUrl ? `Reply on WhatsApp: ${waUrl}` : null,
    `Admin: ${adminUrl}`,
  ]
    .filter((line) => line !== null) // null = skip; '' = deliberate blank line
    .join('\n');

  await emailService.sendEmail({ to: to.join(', '), subject, html, text });
};

module.exports = { notifyNewInquiry, parseRecipients, phoneDigits };
