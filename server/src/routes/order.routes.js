const router = require('express').Router();
const orderController = require('../controllers/order.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');
const { createOrderValidator } = require('../validators/order.validator');
const { body } = require('express-validator');

const statusValidator = [
  body('status')
    .isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
    .withMessage('Invalid order status'),
];
const trackingValidator = [
  body('trackingNumber').trim().notEmpty().withMessage('Tracking number is required'),
];

router.use(protect);

// Order creation is disabled — products are sold by inquiry. Existing orders stay viewable.
// To re-enable: router.post('/', createOrderValidator, validate, orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/stats', admin, orderController.getOrderStats);
router.get('/:id', orderController.getOrderById);

// Admin routes
router.get('/', admin, orderController.getAllOrders);
router.put('/:id/status', admin, statusValidator, validate, orderController.updateOrderStatus);
router.put('/:id/tracking', admin, trackingValidator, validate, orderController.updateOrderTracking);

module.exports = router;
