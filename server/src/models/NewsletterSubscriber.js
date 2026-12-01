const mongoose = require('mongoose');

const newsletterSubscriberSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  isActive: { type: Boolean, default: true },
  // CASL: record when the person gave express consent (unset for legacy subscribers)
  consentAt: Date,
  // Secret token used in the unsubscribe link inside every email
  unsubscribeToken: { type: String, unique: true, sparse: true, select: false },
  subscribedAt: { type: Date, default: Date.now },
  unsubscribedAt: Date,
});

newsletterSubscriberSchema.index({ isActive: 1 });

module.exports = mongoose.model(
  'NewsletterSubscriber',
  newsletterSubscriberSchema
);
