const asyncHandler = require('../middleware/asyncHandler');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const AppError = require('../utils/AppError');

exports.subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing) {
    if (existing.isActive) {
      return res.json({ success: true, message: 'Already subscribed' });
    }
    existing.isActive = true;
    existing.unsubscribedAt = undefined;
    existing.subscribedAt = new Date();
    await existing.save();
    return res.json({ success: true, message: 'Re-subscribed successfully' });
  }

  await NewsletterSubscriber.create({ email });
  res.status(201).json({ success: true, message: 'Subscribed successfully!' });
});

exports.getSubscribers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.active !== undefined) {
    filter.isActive = req.query.active === 'true';
  }

  const [subscribers, total] = await Promise.all([
    NewsletterSubscriber.find(filter).sort('-subscribedAt').skip(skip).limit(limit),
    NewsletterSubscriber.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { subscribers },
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

exports.deleteSubscriber = asyncHandler(async (req, res) => {
  const subscriber = await NewsletterSubscriber.findByIdAndDelete(req.params.id);
  if (!subscriber) throw AppError.notFound('Subscriber');
  res.json({ success: true, message: 'Subscriber removed' });
});
