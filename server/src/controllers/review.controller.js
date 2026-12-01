const asyncHandler = require('../middleware/asyncHandler');
const Review = require('../models/Review');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');

exports.getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    isApproved: true,
  })
    .populate('user', 'name avatar')
    .sort('-createdAt');

  res.json({ success: true, data: { reviews } });
});

exports.createReview = asyncHandler(async (req, res) => {
  const { product: productId, rating, title, comment } = req.body;

  if (typeof productId !== 'string' || !/^[a-f\d]{24}$/i.test(productId)) {
    throw AppError.badRequest('A valid product id is required');
  }
  if (!(await Product.exists({ _id: productId }))) {
    throw AppError.notFound('Product');
  }

  const existing = await Review.findOne({
    user: req.user._id,
    product: productId,
  });

  if (existing) {
    throw AppError.conflict('You have already reviewed this product');
  }

  // Whitelist fields — clients must never set isApproved/user themselves
  const review = await Review.create({
    user: req.user._id,
    product: productId,
    rating,
    title,
    comment,
  });
  res.status(201).json({
    success: true,
    data: { review },
    message: 'Review submitted for approval',
  });
});

exports.updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!review) throw AppError.notFound('Review');

  Object.assign(review, {
    rating: req.body.rating ?? review.rating,
    title: req.body.title ?? review.title,
    comment: req.body.comment ?? review.comment,
    isApproved: false, // re-submit for approval on edit
  });

  await review.save();
  res.json({ success: true, data: { review }, message: 'Review updated' });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const query = { _id: req.params.id };
  if (req.user.role !== 'admin') {
    query.user = req.user._id;
  }

  const review = await Review.findOneAndDelete(query);
  if (!review) throw AppError.notFound('Review');

  res.json({ success: true, message: 'Review deleted' });
});

// Admin: list reviews awaiting moderation
exports.getPendingReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ isApproved: false })
    .populate('user', 'name email')
    .populate('product', 'name slug')
    .sort('-createdAt');
  res.json({ success: true, data: { reviews } });
});

// Admin: approve a review (reviews are hidden until approved)
exports.approveReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw AppError.notFound('Review');
  review.isApproved = true;
  await review.save(); // post-save hook recalculates the product rating
  res.json({ success: true, data: { review }, message: 'Review approved' });
});
