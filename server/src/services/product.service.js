const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const APIFeatures = require('../utils/apiFeatures');
const createSlug = require('../utils/slugify');
const cloudinary = require('../config/cloudinary');
const { photosFirst } = require('../utils/homeProducts');
const { normaliseVariants } = require('../utils/variants');

const PUBLIC_FILTERS = [
  'category', 'isFeatured', 'isPreorder', 'isInStock', 'tags', 'packSize',
];
// Prices are never exposed publicly — products are sold by inquiry
const HIDE_PRICES = '-price -salePrice -isOnSale';
const ADMIN_FILTERS = [...PUBLIC_FILTERS, 'isActive', 'stock', 'sku'];
const SORTABLE = ['name', 'createdAt', 'averageRating', 'stock'];
const ADMIN_SORTABLE = [...SORTABLE, 'price'];
const SELECTABLE = [
  'name', 'slug', 'description', 'shortDescription', 'minOrderCartons', 'images', 'category', 'stock', 'isInStock', 'isPreorder',
  'preorderMessage', 'preorderReleaseDate', 'packSize', 'tags',
  'isFeatured', 'averageRating', 'reviewCount', 'weight', 'variants',
];

// Fields an admin may never set directly through the API
const PROTECTED_FIELDS = ['_id', 'slug', 'images', 'averageRating', 'reviewCount', 'createdAt', 'updatedAt', '__v'];
// What buyers see: sizes that an admin switched off are not shown (the product's stock already leaves them out)
// SKU and HS code are for admins only: buyers never get them, not even by asking for the field
const toPublic = (product, { isAdmin = false } = {}) => {
  const item = typeof product?.toJSON === 'function' ? product.toJSON() : { ...product };
  if (Array.isArray(item.variants)) item.variants = item.variants.filter((v) => v.isActive !== false);
  if (!isAdmin) {
    delete item.sku;
    delete item.hsCode;
    if (Array.isArray(item.variants)) {
      item.variants = item.variants.map(({ sku, hsCode, ...rest }) => rest); // eslint-disable-line no-unused-vars
    }
  }
  return item;
};
const toPublicList = (products) => products.map((p) => toPublic(p));

const stripProtected = (data) => {
  const clean = { ...data };
  PROTECTED_FIELDS.forEach((f) => delete clean[f]);
  return clean;
};

class ProductService {
  /** Clean the sizes an admin sent (throws a 400 with a clear message) and make sure no SKU is used twice in the shop. */
  async prepareVariants(data, productId) {
    if (data.variants === undefined) return;
    const { variants, error } = normaliseVariants(data.variants);
    if (error) throw AppError.badRequest(error);
    data.variants = variants;

    const skus = variants.map((v) => v.sku).filter(Boolean);
    if (!skus.length) return;
    const clash = await Product.findOne({
      ...(productId ? { _id: { $ne: productId } } : {}),
      $or: [{ sku: { $in: skus } }, { 'variants.sku': { $in: skus } }],
    }).select('name sku variants.sku');
    if (clash) {
      const used = skus.find((k) => clash.sku === k || clash.variants.some((v) => v.sku === k));
      throw AppError.badRequest(`The SKU "${used}" is already used by "${clash.name}"`);
    }
  }

  async getProducts(queryStr) {
    // Count total matching documents for pagination metadata
    const countQuery = Product.find({ isActive: true });
    const countFeatures = new APIFeatures(countQuery, queryStr, {
      filterableFields: PUBLIC_FILTERS,
    })
      .filter()
      .search(['name', 'description', 'tags', 'variants.label']);
    const total = await countFeatures.query.countDocuments();

    // Fetch paginated results
    const features = new APIFeatures(
      Product.find({ isActive: true }).populate('category', 'name slug'),
      queryStr,
      {
        filterableFields: PUBLIC_FILTERS,
        sortableFields: SORTABLE,
        selectableFields: SELECTABLE,
        defaultSelect: `-__v ${HIDE_PRICES}`,
      }
    )
      .filter()
      .search(['name', 'description', 'tags', 'variants.label'])
      .sort()
      .limitFields()
      .paginate();

    const products = toPublicList(await features.query);

    return {
      products,
      pagination: {
        page: features.page,
        limit: features.limit,
        total,
        pages: Math.ceil(total / features.limit),
      },
    };
  }

  async getProductBySlug(slug, { isAdmin = false } = {}) {
    const product = await Product.findOne({ slug, isActive: true })
      .select(HIDE_PRICES)
      .populate('category', 'name slug');
    if (!product) throw AppError.notFound('Product');
    return toPublic(product, { isAdmin });
  }

  async getProductById(id) {
    const product = await Product.findById(id).populate('category', 'name slug');
    if (!product) throw AppError.notFound('Product');
    return product;
  }

  async getFeaturedProducts(limit = 8) {
    const featured = await Product.find({ isActive: true, isFeatured: true })
      .select(HIDE_PRICES)
      .populate('category', 'name slug')
      .sort('-createdAt')
      .limit(limit);
    return toPublicList(featured);
  }

  /** The products for the home page grid in one query: featured first, then newest; photos before no-photo products. */
  async getHomeProducts(limit = 8) {
    const candidates = await Product.find({ isActive: true })
      .select(HIDE_PRICES)
      .populate('category', 'name slug')
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(Math.max(limit, 40));
    return toPublicList(photosFirst(candidates, limit));
  }

  async getRelatedProducts(productId, limit = 4) {
    const product = await Product.findById(productId);
    if (!product) throw AppError.notFound('Product');

    const related = await Product.find({
      _id: { $ne: productId },
      category: product.category,
      isActive: true,
    })
      .select(HIDE_PRICES)
      .populate('category', 'name slug')
      .limit(limit);
    return toPublicList(related);
  }

  async createProduct(rawData) {
    const data = stripProtected(rawData);
    await this.prepareVariants(data);
    data.slug = createSlug(data.name);

    // Ensure slug uniqueness
    const existing = await Product.findOne({ slug: data.slug });
    if (existing) {
      data.slug = `${data.slug}-${Date.now()}`;
    }

    return Product.create(data);
  }

  async updateProduct(id, rawData) {
    const data = stripProtected(rawData);
    await this.prepareVariants(data, id);
    if (data.name) {
      data.slug = createSlug(data.name);
      const existing = await Product.findOne({
        slug: data.slug,
        _id: { $ne: id },
      });
      if (existing) {
        data.slug = `${data.slug}-${Date.now()}`;
      }
    }

    // findByIdAndUpdate skips save hooks, so keep isInStock in sync here
    const product = await Product.findById(id);
    if (!product) throw AppError.notFound('Product');

    product.set(data);
    await product.save();
    return product.populate('category', 'name slug');
  }

  async deleteProduct(id) {
    const product = await Product.findByIdAndDelete(id);
    if (!product) throw AppError.notFound('Product');

    // Clean up Cloudinary images
    for (const img of product.images) {
      if (img.publicId) {
        cloudinary
          .uploader.destroy(img.publicId)
          .catch((err) =>
            console.error('Cloudinary cleanup failed:', err.message)
          );
      }
    }

    return product;
  }

  async addProductImages(id, files) {
    const product = await Product.findById(id);
    if (!product) {
      // Don't leave orphaned uploads behind
      (files || []).forEach((f) => cloudinary.uploader.destroy(f.filename).catch(() => {}));
      throw AppError.notFound('Product');
    }

    const newImages = files.map((file, index) => ({
      url: file.path,
      publicId: file.filename,
      alt: product.name,
      isPrimary: product.images.length === 0 && index === 0,
    }));

    product.images.push(...newImages);
    await product.save();
    return product;
  }

  /**
   * Remove one photo from a product. It is removed from the product first, so the shop is right even if
   * Cloudinary fails (or the file was already deleted there by hand); Cloudinary clean-up is best effort.
   */
  async deleteProductImage(id, imageId) {
    const product = await Product.findById(id);
    if (!product) throw AppError.notFound('Product');

    const image = product.images.id(imageId);
    if (!image) throw AppError.notFound('Image');

    const wasPrimary = image.isPrimary;
    const publicId = image.publicId;
    image.deleteOne();
    // The main photo went: the next one takes its place
    if (wasPrimary && product.images.length > 0 && !product.images.some((img) => img.isPrimary)) {
      product.images[0].isPrimary = true;
    }
    await product.save();

    if (publicId) {
      cloudinary.uploader
        .destroy(publicId)
        .catch((err) => console.error('Cloudinary cleanup failed:', err.message));
    }
    return product;
  }

  // Admin: get all products including inactive
  async getAllProductsAdmin(queryStr) {
    const countQuery = Product.find();
    const countFeatures = new APIFeatures(countQuery, queryStr, {
      filterableFields: ADMIN_FILTERS,
    })
      .filter()
      .search(['name', 'sku', 'variants.sku']);
    const total = await countFeatures.query.countDocuments();

    const features = new APIFeatures(
      Product.find().populate('category', 'name slug'),
      queryStr,
      { filterableFields: ADMIN_FILTERS, sortableFields: ADMIN_SORTABLE }
    )
      .filter()
      .search(['name', 'sku', 'variants.sku'])
      .sort()
      .paginate();

    const products = await features.query;

    return {
      products,
      pagination: {
        page: features.page,
        limit: features.limit,
        total,
        pages: Math.ceil(total / features.limit),
      },
    };
  }
}

module.exports = new ProductService();
