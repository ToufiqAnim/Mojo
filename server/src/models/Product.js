const mongoose = require('mongoose');

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: String, // Cloudinary public_id for deletion
    alt: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true }
);

// One size / packaging of a product (e.g. 250ml and 1000ml of the same drink). Each has its own SKU, pack, minimum order and stock.
const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: [true, 'Each size needs a label, e.g. 250ml'], trim: true, maxlength: [40, 'Size label cannot exceed 40 characters'] },
    sku: { type: String, uppercase: true, trim: true },
    hsCode: { type: String, trim: true, maxlength: [20, 'HS code cannot exceed 20 characters'] }, // customs code, admin only
    packSize: { type: String, trim: true, maxlength: 100 }, // e.g. "24 x 250ml"
    minOrderCartons: { type: Number, default: 1, min: [1, 'Minimum order must be at least 1 carton'] },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'] },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    shortDescription: {
      type: String,
      maxlength: [300, 'Short description cannot exceed 300 characters'],
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product must belong to a category'],
    },
    images: [productImageSchema],
    // Pricing is optional — products are sold by inquiry (negotiated on WhatsApp)
    price: {
      type: Number,
      min: [0, 'Price cannot be negative'],
    },
    minOrderCartons: {
      type: Number,
      default: 1,
      min: [1, 'Minimum order must be at least 1 carton'],
    },
    salePrice: {
      type: Number,
      min: [0, 'Sale price cannot be negative'],
    },
    isOnSale: { type: Boolean, default: false },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    isInStock: { type: Boolean, default: true },
    isPreorder: { type: Boolean, default: false },
    preorderMessage: {
      type: String,
      maxlength: [300, 'Preorder message cannot exceed 300 characters'],
    },
    preorderReleaseDate: Date,
    weight: Number, // grams
    // Customs (HS) code. Like the SKU, it is for admins only and is never sent to buyers.
    hsCode: { type: String, trim: true, maxlength: [20, 'HS code cannot exceed 20 characters'] },
    // Sizes of this product. When there are any, the buyer picks one, and `stock` / `isInStock` below are worked out from them.
    variants: { type: [variantSchema], default: [] },
    packSize: String, // e.g. "250ml x 24"
    tags: [{ type: String, trim: true, lowercase: true }],
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ─────────────────────────────────────────────────
productSchema.index({ category: 1 });
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ price: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

// ─── Virtual: effective price (sale or regular) ──────────────
productSchema.virtual('effectivePrice').get(function () {
  return this.isOnSale && this.salePrice != null ? this.salePrice : this.price ?? null;
});

// ─── Virtual: discount percentage ────────────────────────────
productSchema.virtual('discountPercentage').get(function () {
  if (!this.isOnSale || !this.salePrice || !this.price || this.salePrice >= this.price) {
    return 0;
  }
  return Math.round(((this.price - this.salePrice) / this.price) * 100);
});

// ─── Virtual: primary image URL ──────────────────────────────
productSchema.virtual('primaryImage').get(function () {
  // `images` is undefined when a query only selects a few fields
  const images = this.images || [];
  const primary = images.find((img) => img.isPrimary);
  return primary ? primary.url : images[0]?.url || null;
});

// ─── Pre-save: auto-manage stock status ──────────────────────
productSchema.pre('save', function () {
  // With sizes, the product's stock is the total of the active sizes
  if (this.variants?.length && this.isModified('variants')) {
    this.stock = this.variants.filter((v) => v.isActive !== false).reduce((sum, v) => sum + (v.stock || 0), 0);
  }
  if (this.isModified('stock') || this.isModified('isPreorder') || this.isModified('variants')) {
    this.isInStock = this.stock > 0 || this.isPreorder;
  }
});

module.exports = mongoose.model('Product', productSchema);
