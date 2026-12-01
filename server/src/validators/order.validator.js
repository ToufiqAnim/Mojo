const { body } = require('express-validator');

const createOrderValidator = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must contain at least one item'),
  body('items.*.product')
    .isMongoId()
    .withMessage('Invalid product ID in order items'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 100 })
    .withMessage('Quantity must be between 1 and 100'),
  body('shippingAddress.fullName')
    .trim()
    .notEmpty()
    .withMessage('Shipping full name is required'),
  body('shippingAddress.line1')
    .trim()
    .notEmpty()
    .withMessage('Shipping address line 1 is required'),
  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('Shipping city is required'),
  body('shippingAddress.postcode')
    .trim()
    .notEmpty()
    .withMessage('Shipping postcode is required'),
  body('shippingAddress.phone').optional().trim(),
  body('notes').optional().trim().isLength({ max: 500 }),
];

module.exports = { createOrderValidator };
