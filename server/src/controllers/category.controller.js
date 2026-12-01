const asyncHandler = require('../middleware/asyncHandler');
const categoryService = require('../services/category.service');

exports.getAllCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.user?.role === 'admin';
  const categories = await categoryService.getAllCategories(includeInactive);
  res.json({ success: true, data: { categories } });
});

exports.getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryBySlug(req.params.slug);
  res.json({ success: true, data: { category } });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({
    success: true,
    data: { category },
    message: 'Category created',
  });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.json({ success: true, data: { category }, message: 'Category updated' });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
});
