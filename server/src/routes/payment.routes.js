const router = require('express').Router();
const paymentController = require('../controllers/payment.controller');
const { protect } = require('../middleware/auth');

router.post('/create-intent', protect, paymentController.createPaymentIntent);
router.post('/webhook', paymentController.webhook);

module.exports = router;
