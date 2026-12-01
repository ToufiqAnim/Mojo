const crypto = require('crypto');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const env = require('../config/env');

const newToken = () => crypto.randomBytes(24).toString('hex');

/**
 * Returns the one-click unsubscribe link for a subscriber, creating a token if
 * they don't have one yet. Put this link in EVERY marketing email (CASL requires it).
 */
const getUnsubscribeUrl = async (subscriberId) => {
  let sub = await NewsletterSubscriber.findById(subscriberId).select('+unsubscribeToken');
  if (!sub) return null;
  if (!sub.unsubscribeToken) {
    sub.unsubscribeToken = newToken();
    await sub.save();
  }
  return `${env.clientUrl}/unsubscribe?token=${sub.unsubscribeToken}`;
};

module.exports = { newToken, getUnsubscribeUrl };
