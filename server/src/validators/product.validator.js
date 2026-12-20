const { body, param } = require('express-validator');

const createProductValidator = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('category').notEmpty().withMessage('Category is required').isMongoId().withMessage('Invalid category ID'),
  body('price')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('minOrderCartons')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Minimum order must be at least 1 carton'),
  body('salePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Sale price must be a positive number'),
  body('isOnSale').optional().isBoolean(),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
  body('isPreorder').optional().isBoolean(),
  body('preorderMessage').optional().trim().isLength({ max: 300 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('shortDescription').optional().trim().isLength({ max: 300 }),
  body('packSize').optional().trim(),
  body('weight').optional().isFloat({ min: 0 }),
  body('tags').optional().isArray(),
  body('isFeatured').optional().isBoolean(),
  body('variants').optional().isArray({ max: 20 }).withMessage('Sizes must be a list of at most 20'),
  body('hsCode').optional({ values: 'null' }).trim().isLength({ max: 20 }).withMessage('HS code cannot exceed 20 characters'),
  body('isActive').optional().isBoolean(),
];

const updateProductValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
  body('category').optional().isMongoId().withMessage('Invalid category ID'),
  body('price').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('minOrderCartons').optional().isInt({ min: 1 }).withMessage('Minimum order must be at least 1 carton'),
  body('salePrice').optional().isFloat({ min: 0 }).withMessage('Sale price must be a positive number'),
  body('isOnSale').optional().isBoolean(),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('isPreorder').optional().isBoolean(),
  body('preorderMessage').optional().trim().isLength({ max: 300 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('shortDescription').optional().trim().isLength({ max: 300 }),
  body('packSize').optional().trim(),
  body('weight').optional().isFloat({ min: 0 }),
  body('tags').optional().isArray(),
  body('isFeatured').optional().isBoolean(),
  body('variants').optional().isArray({ max: 20 }).withMessage('Sizes must be a list of at most 20'),
  body('hsCode').optional({ values: 'null' }).trim().isLength({ max: 20 }).withMessage('HS code cannot exceed 20 characters'),
  body('isActive').optional().isBoolean(),
];

const deleteImageValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
  param('imageId').isMongoId().withMessage('Invalid image ID'),
];

module.exports = {
  createProductValidator,
  updateProductValidator,
  deleteImageValidator,
};
