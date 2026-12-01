const mongoose = require('mongoose');

const staticPageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Page title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    content: {
      type: String,
      required: [true, 'Page content is required'],
    },
    metaTitle: String,
    metaDescription: {
      type: String,
      maxlength: [160, 'Meta description should not exceed 160 characters'],
    },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

staticPageSchema.index({ isPublished: 1 });

module.exports = mongoose.model('StaticPage', staticPageSchema);
