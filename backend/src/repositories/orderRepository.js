// ============================================================================
// src/repositories/orderRepository.js
//
<<<<<<< HEAD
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
=======
// Handles all reads/writes for customer orders, backed by MySQL via
// Prisma. Order.paymentMethod/paymentStatus/orderStatus are native MySQL
// ENUMs (uppercase, e.g. "PAID"), but the rest of the app (controllers,
// frontend) works with lowercase strings (e.g. "paid") - the mapping
// happens right here so nothing else has to know the difference.
// ============================================================================

const prisma = require('../config/prismaClient');

const ORDER_INCLUDE = { items: true };

function toOrder(order) {
  if (!order) return null;
  return {
    id: order.id,
    userId: order.userId,
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      image: item.image,
      price: Number(item.price),
      scale: item.scale,
      quantity: item.quantity,
      lineTotal: Math.round(Number(item.price) * item.quantity * 100) / 100,
    })),
    shippingAddress: order.shippingAddress,
    subtotal: Number(order.subtotal),
    shipping: Number(order.shipping),
    tax: Number(order.tax),
    total: Number(order.total),
    paymentMethod: order.paymentMethod.toLowerCase(),
    paymentStatus: order.paymentStatus.toLowerCase(),
    orderStatus: order.orderStatus.toLowerCase(),
    paymentIntentId: order.paymentIntentId,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

/** Uppercases whichever enum-backed fields are present in an update payload. */
function toEnumUpdates(updates) {
  const mapped = { ...updates };
  if (mapped.paymentStatus) mapped.paymentStatus = mapped.paymentStatus.toUpperCase();
  if (mapped.orderStatus) mapped.orderStatus = mapped.orderStatus.toUpperCase();
  if (mapped.paymentMethod) mapped.paymentMethod = mapped.paymentMethod.toUpperCase();
  return mapped;
}

const orderRepository = {
  /** All orders placed by one user, most recent first. */
  async findByUser(userId) {
    const orders = await prisma.order.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrder);
  },

  /** Every order in the system (used by admin dashboards). */
  async findAll() {
    const orders = await prisma.order.findMany({
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrder);
  },

  async findById(id) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    return toOrder(order);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },

  /**
   * Creates a new order in "pending_payment" status. The order becomes
   * "paid" once Stripe/PayPal confirms the payment went through (see
   * paymentController.js).
   */
<<<<<<< HEAD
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
=======
  async create({ userId, items, shippingAddress, subtotal, shipping, tax, total, paymentMethod }) {
    const order = await prisma.order.create({
      data: {
        userId,
        shippingAddress,
        subtotal,
        shipping,
        tax,
        total,
        paymentMethod: paymentMethod.toUpperCase(),
        paymentStatus: 'PENDING',
        orderStatus: 'PROCESSING',
        items: {
          create: items.map((item) => ({
            productId: item.productId || null,
            name: item.name,
            image: item.image || null,
            price: item.price,
            quantity: item.quantity,
            scale: item.scale || null,
          })),
        },
      },
      include: ORDER_INCLUDE,
    });
    return toOrder(order);
  },

  async update(id, updates) {
    const order = await prisma.order.update({
      where: { id },
      data: toEnumUpdates(updates),
      include: ORDER_INCLUDE,
    });
    return toOrder(order);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },
};

module.exports = orderRepository;
