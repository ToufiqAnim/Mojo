const mongoose = require('mongoose');

const inquiryItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    // The chosen size, for products that have sizes (`name` already includes it, e.g. "Frutika Mango – 250ml")
    variant: { type: mongoose.Schema.Types.ObjectId },
    variantLabel: String,
    name: { type: String, required: true },
    sku: String,
    packSize: String,
    cartons: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const inquirySchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    items: {
      type: [inquiryItemSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: 'Inquiry must contain at least one product',
      },
    },
    buyer: {
      name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
      company: { type: String, trim: true, maxlength: 150 },
      phone: { type: String, trim: true, maxlength: 30 },
      email: { type: String, trim: true, lowercase: true, maxlength: 150 },
      city: { type: String, trim: true, maxlength: 100 },
    },
    notes: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['new', 'contacted', 'negotiating', 'won', 'ready_for_delivery', 'delivered', 'lost'],
      default: 'new',
    },
    adminNotes: { type: String, trim: true, maxlength: 1000 },
    // Stock taken when the inquiry was marked delivered: exactly what was removed, so it can be put back
    stockTakenAt: Date,
    stockTaken: {
      type: [
        new mongoose.Schema(
          { product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, variant: { type: mongoose.Schema.Types.ObjectId }, name: String, cartons: { type: Number, min: 0 } },
          { _id: false }
        ),
      ],
      default: undefined,
    },
  },
  { timestamps: true }
);

inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
