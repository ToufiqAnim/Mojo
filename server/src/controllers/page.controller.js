const mongoose = require('mongoose');
const asyncHandler = require('../middleware/asyncHandler');
const StaticPage = require('../models/StaticPage');
const AppError = require('../utils/AppError');
const createSlug = require('../utils/slugify');

exports.getPublishedPages = asyncHandler(async (req, res) => {
  const pages = await StaticPage.find({ isPublished: true })
    .select('title slug metaTitle metaDescription')
    .sort('title');
  res.json({ success: true, data: { pages } });
});

exports.getPageBySlug = asyncHandler(async (req, res) => {
  const page = await StaticPage.findOne({
    slug: req.params.slug,
    isPublished: true,
  });
  if (!page) throw AppError.notFound('Page');
  res.json({ success: true, data: { page } });
});

const pickPage = (body) => {
  const out = {};
  ['title', 'content', 'metaTitle', 'metaDescription', 'isPublished'].forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  return out;
};

exports.createPage = asyncHandler(async (req, res) => {
  const data = pickPage(req.body);
  if (!data.title) throw AppError.badRequest('Page title is required');
  data.slug = createSlug(data.title);
  const page = await StaticPage.create(data);
  res.status(201).json({ success: true, data: { page }, message: 'Page created' });
});

exports.updatePage = asyncHandler(async (req, res) => {
  const data = pickPage(req.body);
  if (data.title) data.slug = createSlug(data.title);
  const page = await StaticPage.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!page) throw AppError.notFound('Page');
  res.json({ success: true, data: { page }, message: 'Page updated' });
});

exports.deletePage = asyncHandler(async (req, res) => {
  const page = await StaticPage.findByIdAndDelete(req.params.id);
  if (!page) throw AppError.notFound('Page');
  res.json({ success: true, message: 'Page deleted' });
});

// Admin: one page by id, including unpublished ones (used by the edit form)
exports.getPageByIdAdmin = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw AppError.notFound('Page');
  const page = await StaticPage.findById(req.params.id);
  if (!page) throw AppError.notFound('Page');
  res.json({ success: true, data: { page } });
});

// Admin: list all pages including unpublished
exports.getAllPages = asyncHandler(async (req, res) => {
  const pages = await StaticPage.find().sort('-updatedAt');
  res.json({ success: true, data: { pages } });
});
