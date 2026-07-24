// ============================================================================
// src/controllers/orderController.js
//
// Turns a user's cart into a real Order record. Creating the order is
// SEPARATE from paying for it - we create the order first (status
// "pending"), then the frontend uses the paymentController endpoints to
// actually charge the customer via Stripe or PayPal, which then marks the
// order as "paid".
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const orderRepository = require('../repositories/orderRepository');
const cartRepository = require('../repositories/cartRepository');
const { populateCart } = require('./cartController');

const FREE_SHIPPING_THRESHOLD = 75;
const FLAT_SHIPPING_RATE = 9.99;
const TAX_RATE = 0.0; // Plug in real tax-calculation logic (e.g. a tax API) here later.

/**
 * POST /api/orders
 * Body: { shippingAddress, paymentMethod }
 * Reads the user's CURRENT cart (never trusts prices/items from the
 * request body directly) and snapshots it into a new order.
 */
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  if (!['stripe', 'paypal'].includes(paymentMethod)) {
    throw new ApiError(400, 'paymentMethod must be "stripe" or "paypal".');
  }

<<<<<<< HEAD
  const cart = cartRepository.getOrCreateCart(req.user.id);
  const populated = populateCart(cart);
=======
  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const populated = await populateCart(cart);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50

  if (populated.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  const subtotal = populated.subtotal;
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_RATE;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = Math.round((subtotal + shipping + tax) * 100) / 100;

<<<<<<< HEAD
  const order = orderRepository.create({
=======
  const order = await orderRepository.create({
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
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
<<<<<<< HEAD
  const orders = orderRepository.findByUser(req.user.id);
=======
  const orders = await orderRepository.findByUser(req.user.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  res.json({ success: true, data: { orders } });
});

/** GET /api/orders/:id */
const getOrderById = asyncHandler(async (req, res) => {
<<<<<<< HEAD
  const order = orderRepository.findById(req.params.id);
=======
  const order = await orderRepository.findById(req.params.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  if (!order) throw new ApiError(404, 'Order not found.');

  // Customers may only view their own orders; admins may view any order.
  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  res.json({ success: true, data: { order } });
});

/** GET /api/orders/admin/all - every order, admin only */
const getAllOrders = asyncHandler(async (req, res) => {
<<<<<<< HEAD
  const orders = orderRepository.findAll();
=======
  const orders = await orderRepository.findAll();
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  res.json({ success: true, data: { orders } });
});

/** PUT /api/orders/:id/status - admin only, e.g. mark "shipped" */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus } = req.body;
  const allowedStatuses = ['processing', 'shipped', 'delivered', 'cancelled'];
  if (!allowedStatuses.includes(orderStatus)) {
    throw new ApiError(400, `orderStatus must be one of: ${allowedStatuses.join(', ')}`);
  }

<<<<<<< HEAD
  const order = orderRepository.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const updated = orderRepository.update(order.id, { orderStatus });
=======
  const order = await orderRepository.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const updated = await orderRepository.update(order.id, { orderStatus });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  res.json({ success: true, message: 'Order status updated.', data: { order: updated } });
});

module.exports = { createOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus };
