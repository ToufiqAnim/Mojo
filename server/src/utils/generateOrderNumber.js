const Order = require('../models/Order');

/**
 * Generate a unique order number in format: MOJO-YYYYNNNN
 * e.g. MOJO-20250001, MOJO-20250002
 */
const generateOrderNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `MOJO-${year}`;

  const lastOrder = await Order.findOne({
    orderNumber: new RegExp(`^${prefix}`),
  })
    .sort({ orderNumber: -1 })
    .select('orderNumber');

  let nextNumber = 1;
  if (lastOrder) {
    const lastNumber = parseInt(lastOrder.orderNumber.replace(prefix, ''), 10);
    nextNumber = (Number.isNaN(lastNumber) ? 0 : lastNumber) + 1;
  }

  return `${prefix}${String(nextNumber).padStart(4, '0')}`;
};

module.exports = generateOrderNumber;
