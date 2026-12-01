const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    image: String,
    ctaText: { type: String, trim: true },
    ctaLink: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: 'Mojo Soft Drinks Canada' },
    tagline: { type: String, default: 'The Real Alternative Cola' },
    contactPhone: { type: String, default: '' }, // set in Admin → Settings
    whatsappNumber: {
      type: String,
      trim: true,
      default: '',
      match: [/^\d{7,15}$/, 'WhatsApp number must be digits only, with country code (no + or spaces)'],
    },
    contactEmail: { type: String, default: '' }, // set in Admin → Settings
    shippingInfoText: {
      type: String,
      default: '3-5 days SHIPPING (Mainland Canada)',
    },
    minimumOrderAmount: { type: Number, default: 25.8 },
    flatShippingRate: { type: Number, default: 6.99 },
    freeShippingThreshold: Number,
    vatRate: { type: Number, default: 0 },
    banners: [bannerSchema],
    socialLinks: {
      facebook: String,
      instagram: String,
      twitter: String,
      tiktok: String,
    },
  },
  { timestamps: true }
);

// Ensure only one settings document exists
siteSettingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
