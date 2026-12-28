// ============================================================================
// src/controllers/orderController.js
//
// Handles order creation (Stripe, PayPal, and Cash on Delivery), stock
// validation, customer order history, and admin order fulfillment updates.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const orderRepository = require('../repositories/orderRepository');
const cartRepository = require('../repositories/cartRepository');
const { populateCart } = require('./cartController');
const { notifyOrderPlacedInBackground } = require('../services/notificationService');
const {
  FREE_SHIPPING_THRESHOLD,
  FLAT_SHIPPING_RATE,
  TAX_RATE,
  COD_ONLY_MODE,
  STRIPE_ENABLED,
  PAYPAL_ENABLED,
  COD_ENABLED,
  COD_FEE,
  COD_MAX_AMOUNT,
} = require('../config/env');

/**
 * Checks that every item in the populated cart is in stock (aggregating
 * quantities if multiple scale variants share the same productId).
 */
function assertStockAvailable(items) {
  const totalsByProduct = new Map();
  for (const item of items) {
    const entry = totalsByProduct.get(item.productId) || {
      name: item.name,
      stock: item.stock,
      requested: 0,
    };
    entry.requested += item.quantity;
    totalsByProduct.set(item.productId, entry);
  }

  for (const { name, stock, requested } of totalsByProduct.values()) {
    if (stock <= 0) {
      throw new ApiError(409, `"${name}" is out of stock. Please remove it from your cart.`);
    }
    if (requested > stock) {
      throw new ApiError(409, `Only ${stock} unit(s) of "${name}" are available. Please adjust your cart.`);
    }
  }
}

/**
 * POST /api/orders
 * Body: { shippingAddress, paymentMethod }
 * Supports "stripe", "paypal", and "cod" (Cash on Delivery).
 */
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  if (!['stripe', 'paypal', 'cod'].includes(paymentMethod)) {
    throw new ApiError(400, 'paymentMethod must be "stripe", "paypal", or "cod".');
  }

  if (COD_ONLY_MODE && paymentMethod !== 'cod') {
    throw new ApiError(400, 'Only Cash on Delivery (COD) is currently available.');
  }

  if (paymentMethod === 'stripe' && !STRIPE_ENABLED) {
    throw new ApiError(503, 'Card / Stripe checkout is currently unavailable. Please choose another payment method.');
  }
  if (paymentMethod === 'paypal' && !PAYPAL_ENABLED) {
    throw new ApiError(503, 'PayPal checkout is currently unavailable. Please choose another payment method.');
  }
  if (paymentMethod === 'cod' && !COD_ENABLED) {
    throw new ApiError(400, 'Cash on Delivery is currently disabled.');
  }

  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const populated = await populateCart(cart);

  if (populated.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  assertStockAvailable(populated.items);

  const subtotal = populated.subtotal;

  if (paymentMethod === 'cod' && COD_MAX_AMOUNT > 0 && subtotal > COD_MAX_AMOUNT) {
    throw new ApiError(
      400,
      `Cash on Delivery is available for orders up to $${COD_MAX_AMOUNT.toFixed(2)}. Please choose Card or PayPal.`
    );
  }

  const baseShipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_RATE;
  const shipping = Math.round((baseShipping + (paymentMethod === 'cod' ? COD_FEE : 0)) * 100) / 100;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = Math.round((subtotal + shipping + tax) * 100) / 100;

  if (paymentMethod === 'cod') {
    const order = await orderRepository.createCodOrder({
      userId: req.user.id,
      items: populated.items,
      shippingAddress,
      subtotal,
      shipping,
      tax,
      total,
    });

    notifyOrderPlacedInBackground(order);

    return res.status(201).json({
      success: true,
      message: 'Order placed with Cash on Delivery! Pay upon delivery.',
      data: { order },
    });
  }

  const order = await orderRepository.create({
    userId: req.user.id,
    items: populated.items,
    shippingAddress,
    subtotal,
    shipping,
    tax,
    total,
    paymentMethod,
  });

  res.status(201).json({ success: true, message: 'Order created. Proceed to payment.', data: { order } });
});

/** GET /api/orders - the logged-in user's own order history */
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderRepository.findByUser(req.user.id);
  res.json({ success: true, data: { orders } });
});

/** GET /api/orders/:id */
const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderRepository.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  res.json({ success: true, data: { order } });
});

/** GET /api/orders/admin/all - every order, admin only */
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await orderRepository.findAll();
  res.json({ success: true, data: { orders } });
});

/**
 * PUT /api/orders/:id/status - admin only
 * Allows updating orderStatus and/or paymentStatus (e.g., marking COD orders
 * as paid once cash is collected upon delivery, or restocking on cancel).
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus } = req.body;
  const allowedOrderStatuses = ['processing', 'shipped', 'delivered', 'cancelled'];
  const allowedPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];

  if (!orderStatus && !paymentStatus) {
    throw new ApiError(400, 'Please provide orderStatus or paymentStatus to update.');
  }

  if (orderStatus && !allowedOrderStatuses.includes(orderStatus)) {
    throw new ApiError(400, `orderStatus must be one of: ${allowedOrderStatuses.join(', ')}`);
  }

  if (paymentStatus && !allowedPaymentStatuses.includes(paymentStatus)) {
    throw new ApiError(400, `paymentStatus must be one of: ${allowedPaymentStatuses.join(', ')}`);
  }

  const order = await orderRepository.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const updated = await orderRepository.updateStatus(order.id, { orderStatus, paymentStatus });
  res.json({ success: true, message: 'Order updated.', data: { order: updated } });
});

module.exports = { createOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus };
