const mongoose = require("mongoose");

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
    siteName: { type: String, default: 'Akij Food & Beverage Canada' },
    tagline: { type: String, default: "The Real Alternative Cola" },
    contactPhone: { type: String, default: "" }, // set in Admin → Settings
    whatsappNumber: {
      type: String,
      trim: true,
      default: "",
      match: [
        /^\d{7,15}$/,
        "WhatsApp number must be digits only, with country code (no + or spaces)",
      ],
    },
    // Comma-separated list (max 5) of addresses that get an email for every new inquiry
    inquiryAlertEmail: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (v) => {
          if (!v) return true;
          const list = v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          return (
            list.length <= 5 &&
            list.every((e) => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(e))
          );
        },
        message:
          "Alert emails must be valid addresses separated by commas (maximum 5)",
      },
    },
    contactEmail: { type: String, default: "" }, // set in Admin → Settings
    contactAddress: { type: String, trim: true, maxlength: 300, default: "" }, // business address shown in the footer
    shippingInfoText: {
      type: String,
      default: "3-5 days SHIPPING (Canada)",
    },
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

module.exports = mongoose.model("SiteSettings", siteSettingsSchema);
