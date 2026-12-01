const asyncHandler = require('../middleware/asyncHandler');
const paymentService = require('../services/payment.service');
const orderService = require('../services/order.service');
const AppError = require('../utils/AppError');

exports.createPaymentIntent = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (typeof orderId !== 'string' || !/^[a-f\d]{24}$/i.test(orderId)) {
    throw AppError.badRequest('A valid orderId is required');
  }
  const order = await orderService.getOrderById(orderId, req.user._id);

  const result = await paymentService.createPaymentIntent(order);
  res.json({ success: true, data: result });
});

exports.webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const result = await paymentService.handleWebhook(req.body, signature);
  res.json(result);
});
