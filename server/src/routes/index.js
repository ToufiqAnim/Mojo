const router = require('express').Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const productRoutes = require('./product.routes');
const categoryRoutes = require('./category.routes');
const orderRoutes = require('./order.routes');
const reviewRoutes = require('./review.routes');
const newsletterRoutes = require('./newsletter.routes');
const settingsRoutes = require('./settings.routes');
const pageRoutes = require('./page.routes');
const inquiryRoutes = require('./inquiry.routes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/orders', orderRoutes);
// Payments are disabled: products are sold by inquiry (see /inquiries).
// payment.routes.js is kept in the codebase in case online checkout returns.
router.use('/reviews', reviewRoutes);
router.use('/newsletter', newsletterRoutes);
router.use('/settings', settingsRoutes);
router.use('/pages', pageRoutes);
router.use('/inquiries', inquiryRoutes);

module.exports = router;
