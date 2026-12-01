const Order = require('../models/Order');
const Product = require('../models/Product');
const SiteSettings = require('../models/SiteSettings');
const AppError = require('../utils/AppError');
const generateOrderNumber = require('../utils/generateOrderNumber');
const emailService = require('./email.service');

class OrderService {
  async createOrder(userId, orderData) {
    const { shippingAddress, notes } = orderData;

    // Merge duplicate product lines so stock checks are accurate
    const merged = new Map();
    for (const item of orderData.items) {
      const key = String(item.product);
      merged.set(key, (merged.get(key) || 0) + Number(item.quantity));
    }

    // Validate products and calculate totals from DB (prevents price tampering)
    const orderItems = [];
    let itemsTotal = 0;

    for (const [productId, quantity] of merged) {
      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        throw AppError.badRequest(`Product not available: ${productId}`);
      }

      if (!product.isPreorder && (!product.isInStock || product.stock < quantity)) {
        throw AppError.badRequest(
          product.stock > 0
            ? `Insufficient stock for "${product.name}". Available: ${product.stock}`
            : `"${product.name}" is out of stock`
        );
      }

      const price =
        product.isOnSale && product.salePrice != null
          ? product.salePrice
          : product.price;
      const subtotal = Math.round(price * quantity * 100) / 100;

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.primaryImage,
        price,
        quantity,
        subtotal,
        isPreorder: product.isPreorder,
      });

      itemsTotal += subtotal;
    }
    itemsTotal = Math.round(itemsTotal * 100) / 100;

    // Shipping / minimum order rules come from site settings
    const settings = await SiteSettings.getSettings();
    if (settings.minimumOrderAmount && itemsTotal < settings.minimumOrderAmount) {
      throw AppError.badRequest(
        `Minimum order amount is ${settings.minimumOrderAmount.toFixed(2)}`
      );
    }
    const shippingCost =
      settings.freeShippingThreshold && itemsTotal >= settings.freeShippingThreshold
        ? 0
        : settings.flatShippingRate ?? 6.99;
    const tax = Math.round(itemsTotal * (settings.vatRate || 0)) / 100;
    const totalAmount = Math.round((itemsTotal + shippingCost + tax) * 100) / 100;

    // Reserve stock atomically (guards against overselling under concurrency)
    const reserved = [];
    try {
      for (const item of orderItems) {
        if (item.isPreorder) continue;
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
        if (!updated) {
          throw AppError.badRequest(`Insufficient stock for "${item.name}"`);
        }
        reserved.push(item);
        if (updated.stock === 0 && !updated.isPreorder) {
          await Product.updateOne({ _id: updated._id }, { isInStock: false });
        }
      }

      const items = orderItems.map(({ isPreorder, ...rest }) => rest);
      const pickedAddress = {
        fullName: shippingAddress.fullName,
        line1: shippingAddress.line1,
        line2: shippingAddress.line2,
        city: shippingAddress.city,
        county: shippingAddress.county,
        postcode: shippingAddress.postcode,
        country: shippingAddress.country,
        phone: shippingAddress.phone,
      };

      // Retry if two orders race for the same order number
      for (let attempt = 0; ; attempt++) {
        try {
          return await Order.create({
            orderNumber: await generateOrderNumber(),
            user: userId,
            items,
            shippingAddress: pickedAddress,
            itemsTotal,
            shippingCost,
            tax,
            totalAmount,
            notes,
            status: 'pending',
          });
        } catch (err) {
          if (err.code === 11000 && attempt < 4) continue;
          throw err;
        }
      }
    } catch (err) {
      // Roll back any stock we already reserved
      for (const item of reserved) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity }, isInStock: true }
        );
      }
      throw err;
    }
  }

  async getOrderById(orderId, userId = null) {
    const query = { _id: orderId };
    if (userId) query.user = userId;

    const order = await Order.findOne(query).populate('user', 'name email');
    if (!order) throw AppError.notFound('Order');
    return order;
  }

  async getUserOrders(userId, queryParams = {}) {
    const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(queryParams.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: userId })
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Order.countDocuments({ user: userId }),
    ]);

    return {
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async getAllOrders(queryParams = {}) {
    const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(queryParams.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (typeof queryParams.status === 'string') filter.status = queryParams.status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    return {
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async updateOrderStatus(orderId, status) {
    const order = await Order.findById(orderId).populate('user', 'name email');
    if (!order) throw AppError.notFound('Order');

    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: ['refunded'],
      cancelled: [],
      refunded: [],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw AppError.badRequest(
        `Cannot transition from "${order.status}" to "${status}"`
      );
    }

    // Restore stock on cancellation
    if (status === 'cancelled') {
      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity }, isInStock: true }
        );
      }
    }

    order.status = status;
    await order.save();
    return order;
  }

  async updateOrderTracking(orderId, trackingNumber) {
    const order = await Order.findByIdAndUpdate(
      orderId,
      { trackingNumber },
      { new: true, runValidators: true }
    );
    if (!order) throw AppError.notFound('Order');
    return order;
  }

  async confirmPayment(orderId, paymentResult) {
    const order = await Order.findById(orderId).populate('user', 'name email');
    if (!order) throw AppError.notFound('Order');

    // Stripe retries webhooks — only the first one may confirm the order
    if (order.status !== 'pending' || order.paymentResult?.paidAt) {
      return order;
    }

    order.paymentResult = paymentResult;
    order.status = 'confirmed';
    await order.save();

    // Send order confirmation email
    if (order.user?.email) {
      emailService
        .sendOrderConfirmationEmail(order.user.email, order)
        .catch((err) =>
          console.error('Failed to send order confirmation:', err.message)
        );
    }

    return order;
  }

  async getOrderStats() {
    const [totalOrders, revenueStats, statusStats, recentOrders] =
      await Promise.all([
        Order.countDocuments(),
        Order.aggregate([
          {
            $match: {
              status: { $nin: ['cancelled', 'refunded'] },
            },
          },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: '$totalAmount' },
              avgOrderValue: { $avg: '$totalAmount' },
            },
          },
        ]),
        Order.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Order.find()
          .populate('user', 'name email')
          .sort('-createdAt')
          .limit(5),
      ]);

    return {
      totalOrders,
      totalRevenue: revenueStats[0]?.totalRevenue || 0,
      avgOrderValue: revenueStats[0]?.avgOrderValue || 0,
      statusBreakdown: statusStats.reduce((acc, s) => {
        acc[s._id] = s.count;
        return acc;
      }, {}),
      recentOrders,
    };
  }
}

module.exports = new OrderService();
