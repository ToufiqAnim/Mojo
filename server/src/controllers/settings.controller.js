const asyncHandler = require('../middleware/asyncHandler');
const SiteSettings = require('../models/SiteSettings');

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSettings();
  res.json({ success: true, data: { settings } });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  let settings = await SiteSettings.getSettings();
  const allowed = [
    'siteName', 'tagline', 'contactPhone', 'whatsappNumber', 'contactEmail', 'shippingInfoText',
    'minimumOrderAmount', 'flatShippingRate', 'freeShippingThreshold',
    'vatRate', 'banners', 'socialLinks',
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
