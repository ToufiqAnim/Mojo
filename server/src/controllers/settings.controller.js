const asyncHandler = require('../middleware/asyncHandler');
const SiteSettings = require('../models/SiteSettings');

// What any visitor may see. The addresses that receive new-inquiry alerts are private (they would invite spam),
// so they are left out here and only returned to admins by getSettingsAdmin.
const PRIVATE_FIELDS = ['inquiryAlertEmail'];
const toPublic = (settings) => {
  const plain = settings.toObject();
  PRIVATE_FIELDS.forEach((field) => delete plain[field]);
  return plain;
};

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSettings();
  res.json({ success: true, data: { settings: toPublic(settings) } });
});

// Admin: every setting, including the private ones (used by the Settings page)
exports.getSettingsAdmin = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSettings();
  res.json({ success: true, data: { settings } });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  let settings = await SiteSettings.getSettings();
  const allowed = [
    'siteName', 'tagline', 'contactPhone', 'whatsappNumber', 'inquiryAlertEmail', 'contactEmail', 'contactAddress', 'shippingInfoText',
    'banners', 'socialLinks',
  ];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) settings.set(key, req.body[key]);
  });
  await settings.save();

  res.json({
    success: true,
    data: { settings },
    message: 'Settings updated',
  });
});
