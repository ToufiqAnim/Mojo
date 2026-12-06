const asyncHandler = require('../middleware/asyncHandler');
const Inquiry = require('../models/Inquiry');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const { notifyNewInquiry } = require('../services/inquiryAlert.service');

const { previewTransition, stockAction, deliver, undeliver } = require('../services/inquiryStock.service');

const STATUSES = ['new', 'contacted', 'negotiating', 'won', 'ready_for_delivery', 'delivered', 'lost'];

/** INQ-YYYY-NNNN, retried by the caller on a duplicate-key collision */
const nextReference = async () => {
  const prefix = `INQ-${new Date().getFullYear()}-`;
  const last = await Inquiry.findOne({ reference: new RegExp(`^${escapeRegex(prefix)}`) })
    .sort({ reference: -1 })
    .select('reference');
  const lastNum = last ? parseInt(last.reference.slice(prefix.length), 10) : 0;
  return `${prefix}${String((Number.isNaN(lastNum) ? 0 : lastNum) + 1).padStart(4, '0')}`;
};

// Public (optionally authenticated): create an inquiry before opening WhatsApp
exports.createInquiry = asyncHandler(async (req, res) => {
  const { items, buyer = {}, notes } = req.body;

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw AppError.badRequest('Add between 1 and 50 products to your inquiry');
  }

  // Merge duplicate lines
  const merged = new Map();
  for (const item of items) {
    const id = String(item?.product || '');
    const cartons = Number(item?.cartons);
    if (!/^[a-f\d]{24}$/i.test(id) || !Number.isInteger(cartons) || cartons < 1 || cartons > 100000) {
      throw AppError.badRequest('Each product needs a valid id and a carton quantity of at least 1');
    }
    merged.set(id, (merged.get(id) || 0) + cartons);
  }

  const products = await Product.find({
    _id: { $in: [...merged.keys()] },
    isActive: true,
  }).select('name sku packSize minOrderCartons stock isPreorder');
  if (products.length !== merged.size) {
    throw AppError.badRequest('One or more products are no longer available');
  }

  const lines = products.map((p) => {
    const cartons = merged.get(String(p._id));
    if (!p.isPreorder && cartons > p.stock) {
      throw AppError.badRequest(
        p.stock > 0
          ? `Only ${p.stock} carton(s) of "${p.name}" are available`
          : `"${p.name}" is out of stock`
      );
    }
    if (p.minOrderCartons && cartons < p.minOrderCartons) {
      throw AppError.badRequest(
        `Minimum order for "${p.name}" is ${p.minOrderCartons} carton(s)`
      );
    }
    return { product: p._id, name: p.name, sku: p.sku, packSize: p.packSize, cartons };
  });

  const buyerData = {
    name: buyer.name || req.user?.name,
    company: buyer.company,
    phone: buyer.phone || req.user?.phone,
    email: buyer.email || req.user?.email,
    city: buyer.city,
  };

  // The conversation continues on WhatsApp, so a usable phone number is required (checked here, not only in the browser)
  const phoneDigits = String(buyerData.phone || '').replace(/\D/g, '');
  const onlyPhoneCharacters = /^[0-9+() -]+$/.test(String(buyerData.phone || '').trim());
  if (!onlyPhoneCharacters || phoneDigits.length < 7 || phoneDigits.length > 15) {
    throw AppError.badRequest('Please enter a valid phone number, including the country code');
  }

  let inquiry;
  for (let attempt = 0; ; attempt++) {
    try {
      inquiry = await Inquiry.create({
        reference: await nextReference(),
        user: req.user?._id,
        items: lines,
        buyer: buyerData,
        notes,
      });
      break;
    } catch (err) {
      if (err.code === 11000 && attempt < 4) continue;
      throw err;
    }
  }

  // Tell the shop owner by email. Fire-and-forget: a mail problem must never fail the buyer's inquiry.
  notifyNewInquiry(inquiry).catch((err) => console.error('Inquiry alert failed:', err.message));

  res.status(201).json({
    success: true,
    data: { inquiry },
    message: 'Inquiry saved',
  });
});

// Admin
exports.getInquiries = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const filter = {};
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const re = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ reference: re }, { 'buyer.name': re }, { 'buyer.company': re }, { 'buyer.phone': re }];
  }

  const [inquiries, total] = await Promise.all([
    Inquiry.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    Inquiry.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { inquiries },
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// Admin: what moving an inquiry to `status` would do to the stock (shown before the admin confirms)
exports.getStockPreview = asyncHandler(async (req, res) => {
  if (!STATUSES.includes(req.query.status)) throw AppError.badRequest('Invalid status');
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) throw AppError.notFound('Inquiry');
  const preview = await previewTransition(inquiry, req.query.status);
  res.json({ success: true, data: preview });
});

exports.updateInquiry = asyncHandler(async (req, res) => {
  const update = {};
  let nextStatus;
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw AppError.badRequest('Invalid status');
    nextStatus = req.body.status;
    update.status = nextStatus;
  }
  if (typeof req.body.adminNotes === 'string') update.adminNotes = req.body.adminNotes;

  // Delivered takes cartons out of stock; moving it back puts them back. Both need an explicit confirmation.
  let stockResult;
  if (nextStatus !== undefined) {
    const current = await Inquiry.findById(req.params.id);
    if (!current) throw AppError.notFound('Inquiry');
    const action = stockAction(current, nextStatus);

    if (action !== 'none') {
      if (req.body.confirmStock !== true) {
        throw new AppError('Please confirm the stock change first', 409, 'STOCK_CONFIRMATION_REQUIRED');
      }
      stockResult = action === 'take' ? await deliver(req.params.id) : await undeliver(req.params.id, nextStatus);
      delete update.status; // already saved together with the stock change
    }
  }

  const inquiry = Object.keys(update).length
    ? await Inquiry.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true })
    : stockResult || (await Inquiry.findById(req.params.id));
  if (!inquiry) throw AppError.notFound('Inquiry');
  res.json({ success: true, data: { inquiry }, message: 'Inquiry updated' });
});

exports.deleteInquiry = asyncHandler(async (req, res) => {
  const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
  if (!inquiry) throw AppError.notFound('Inquiry');
  res.json({ success: true, message: 'Inquiry deleted' });
});

// Admin: dashboard numbers
exports.getInquiryStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  const weekAgo = new Date(now - 7 * day);
  const twoWeeksAgo = new Date(now - 14 * day);
  const fourteenDaysAgo = new Date(new Date(now - 13 * day).setHours(0, 0, 0, 0));

  const [
    total,
    thisWeek,
    lastWeek,
    byStatus,
    daily,
    topProducts,
    recent,
    lowStock,
  ] = await Promise.all([
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ createdAt: { $gte: weekAgo } }),
    Inquiry.countDocuments({ createdAt: { $gte: twoWeeksAgo, $lt: weekAgo } }),
    Inquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Inquiry.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Inquiry.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $last: '$items.name' },
          inquiries: { $sum: 1 },
          cartons: { $sum: '$items.cartons' },
        },
      },
      { $sort: { inquiries: -1, cartons: -1 } },
      { $limit: 5 },
    ]),
    Inquiry.find().sort('-createdAt').limit(5).select('reference buyer status items createdAt'),
    Product.find({ isActive: true, isPreorder: false, stock: { $lte: 10 } })
      .sort('stock')
      .limit(5)
      .select('name sku stock'),
  ]);

  const statusBreakdown = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  byStatus.forEach((s) => { statusBreakdown[s._id] = s.count; });

  // Fill in days with zero inquiries so the chart has 14 bars
  const dailyMap = Object.fromEntries(daily.map((d) => [d._id, d.count]));
  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(fourteenDaysAgo.getTime() + i * day);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { date: key, count: dailyMap[key] || 0 };
  });

  res.json({
    success: true,
    data: {
      stats: {
        total,
        thisWeek,
        lastWeek,
        newCount: statusBreakdown.new,
        statusBreakdown,
        last14Days,
        topProducts,
        recent,
        lowStock,
      },
    },
  });
});

// Logged-in buyer: their own inquiries (never includes internal admin notes)
exports.getMyInquiries = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = { user: req.user._id };

  const [inquiries, total] = await Promise.all([
    Inquiry.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-adminNotes -user -stockTaken -stockTakenAt -__v'),
    Inquiry.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { inquiries },
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// Admin: how many inquiries are still "new" (used for the badge in the admin menu)
exports.getNewInquiryCount = asyncHandler(async (req, res) => {
  const count = await Inquiry.countDocuments({ status: 'new' });
  res.json({ success: true, data: { count } });
});
