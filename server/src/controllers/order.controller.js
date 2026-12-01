const asyncHandler = require('../middleware/asyncHandler');
const orderService = require('../services/order.service');

exports.createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user._id, req.body);
  res.status(201).json({
    success: true,
    data: { order },
    message: 'Order placed successfully',
  });
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getUserOrders(req.user._id, req.query);
  res.json({ success: true, ...result });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const userId = req.user.role === 'admin' ? null : req.user._id;
  const order = await orderService.getOrderById(req.params.id, userId);
  res.json({ success: true, data: { order } });
});

// Admin
exports.getAllOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getAllOrders(req.query);
  res.json({ success: true, ...result });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    req.body.status
  );
  res.json({ success: true, data: { order }, message: 'Order status updated' });
});

exports.updateOrderTracking = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderTracking(
    req.params.id,
    req.body.trackingNumber
  );
  res.json({ success: true, data: { order }, message: 'Tracking number added' });
});

exports.getOrderStats = asyncHandler(async (req, res) => {
  const stats = await orderService.getOrderStats();
  res.json({ success: true, data: { stats } });
});
