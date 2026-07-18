// ============================================================================
// src/repositories/orderRepository.js
//
// Handles all reads/writes for customer orders.
// ============================================================================

const { v4: uuidv4 } = require('uuid');
const database = require('../data/database');

const COLLECTION = 'orders';

const orderRepository = {
  /** All orders placed by one user, most recent first. */
  findByUser(userId) {
    return database
      .find(COLLECTION, { userId })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  /** Every order in the system (used by admin dashboards). */
  findAll() {
    return database
      .find(COLLECTION, {})
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  findById(id) {
    return database.findById(COLLECTION, id);
  },

  /**
   * Creates a new order in "pending_payment" status. The order becomes
   * "paid" once Stripe/PayPal confirms the payment went through (see
   * paymentController.js).
   */
  create({ userId, items, shippingAddress, subtotal, shipping, tax, total, paymentMethod }) {
    const order = {
      id: uuidv4(),
      userId,
      items, // snapshot of { productId, name, price, quantity, scale, image }
      shippingAddress,
      subtotal,
      shipping,
      tax,
      total,
      paymentMethod, // 'stripe' | 'paypal'
      paymentStatus: 'pending', // 'pending' | 'paid' | 'failed' | 'refunded'
      orderStatus: 'processing', // 'processing' | 'shipped' | 'delivered' | 'cancelled'
      paymentIntentId: null, // filled in once we create a Stripe PaymentIntent / PayPal order
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    database.insert(COLLECTION, order);
    return order;
  },

  update(id, updates) {
    return database.updateById(COLLECTION, id, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  },
};

module.exports = orderRepository;
