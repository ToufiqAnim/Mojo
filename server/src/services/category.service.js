const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const createSlug = require('../utils/slugify');

const pickCategory = (body) => {
  const out = {};
  ['name', 'description', 'image', 'isActive', 'sortOrder'].forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  return out;
};

class CategoryService {
  async getAllCategories(includeInactive = false) {
    const filter = includeInactive ? {} : { isActive: true };
    return Category.find(filter)
      .populate('products')
      .sort('sortOrder name');
  }

  async getCategoryBySlug(slug) {
    const category = await Category.findOne({ slug, isActive: true });
    if (!category) throw AppError.notFound('Category');
    return category;
  }

  async createCategory(rawData) {
    const data = pickCategory(rawData);
    if (!data.name) throw AppError.badRequest('Category name is required');
    data.slug = createSlug(data.name);

    const existing = await Category.findOne({ slug: data.slug });
    if (existing) {
      throw AppError.conflict(
        `Category "${data.name}" already exists`
      );
    }

    return Category.create(data);
  }

  async updateCategory(id, rawData) {
    const data = pickCategory(rawData);
    if (data.name) {
      data.slug = createSlug(data.name);
      const existing = await Category.findOne({
        slug: data.slug,
        _id: { $ne: id },
      });
      if (existing) {
        throw AppError.conflict(`Category "${data.name}" already exists`);
      }
    }

    const category = await Category.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });

    if (!category) throw AppError.notFound('Category');
    return category;
  }

  async deleteCategory(id) {
    // Check if products exist in this category
    const productCount = await Product.countDocuments({ category: id });
    if (productCount > 0) {
      throw AppError.badRequest(
        `Cannot delete category with ${productCount} product(s). Reassign or delete products first.`
      );
    }

    const category = await Category.findByIdAndDelete(id);
    if (!category) throw AppError.notFound('Category');
    return category;
  }
}

module.exports = new CategoryService();
