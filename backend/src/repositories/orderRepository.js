// ============================================================================
// src/repositories/orderRepository.js
//
// Transactional order management with atomic inventory deduction,
// idempotent payment confirmation, and automatic restocking on cancellation.
// ============================================================================

const prisma = require('../config/prismaClient');
const ApiError = require('../utils/ApiError');

const ORDER_INCLUDE = {
  items: true,
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
    },
  },
};

function toOrder(order) {
  if (!order) return null;
  return {
    id: order.id,
    userId: order.userId,
    customer: order.user
      ? {
          id: order.user.id,
          firstName: order.user.firstName,
          lastName: order.user.lastName,
          email: order.user.email,
          phone: order.user.phone || null,
        }
      : undefined,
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
    stockDeducted: Boolean(order.stockDeducted),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function toEnumUpdates(updates) {
  const mapped = { ...updates };
  if (mapped.paymentStatus) mapped.paymentStatus = mapped.paymentStatus.toUpperCase();
  if (mapped.orderStatus) mapped.orderStatus = mapped.orderStatus.toUpperCase();
  if (mapped.paymentMethod) mapped.paymentMethod = mapped.paymentMethod.toUpperCase();
  return mapped;
}

/**
 * Aggregates quantities per productId so multiple scale variants of the same
 * product are validated and decremented together cleanly.
 */
function aggregateByProduct(items) {
  const map = new Map();
  for (const item of items) {
    if (!item.productId) continue;
    const prev = map.get(item.productId) || { name: item.name, quantity: 0 };
    map.set(item.productId, { name: item.name || prev.name, quantity: prev.quantity + item.quantity });
  }
  return map;
}

async function clearUserCartTx(tx, userId) {
  const cart = await tx.cart.findUnique({ where: { userId }, select: { id: true } });
  if (cart) {
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
}

const orderRepository = {
  async findByUser(userId) {
    const orders = await prisma.order.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrder);
  },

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
  },

  /**
   * Creates a pending order for online payment (Stripe / PayPal).
   * Stock is verified before creation and deducted atomically on payment confirmation.
   */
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
        stockDeducted: false,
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

  /**
   * Atomically creates a Cash on Delivery order, decrements product stock,
   * and clears the user's cart in a single database transaction.
   */
  async createCodOrder({ userId, items, shippingAddress, subtotal, shipping, tax, total }) {
    const productTotals = aggregateByProduct(items);

    const order = await prisma.$transaction(async (tx) => {
      for (const [productId, { name, quantity }] of productTotals.entries()) {
        const result = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (result.count === 0) {
          throw new ApiError(409, `"${name}" no longer has enough stock to complete your order.`);
        }
      }

      const created = await tx.order.create({
        data: {
          userId,
          shippingAddress,
          subtotal,
          shipping,
          tax,
          total,
          paymentMethod: 'COD',
          paymentStatus: 'PENDING',
          orderStatus: 'PROCESSING',
          stockDeducted: true,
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

      await clearUserCartTx(tx, userId);
      return created;
    });

    return toOrder(order);
  },

  /**
   * Idempotently confirms payment for a Stripe or PayPal order, decrements
   * stock once (clamped safely at 0 if a race occurred post-capture), and
   * clears the customer's cart server-side.
   */
  async confirmPayment(orderId, { paymentIntentId } = {}) {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });
      if (!order) return null;

      // Already confirmed - idempotent return for duplicate webhook deliveries
      if (order.paymentStatus === 'PAID' && order.stockDeducted) {
        return order;
      }

      if (!order.stockDeducted) {
        const productTotals = aggregateByProduct(order.items);
        for (const [productId, { quantity }] of productTotals.entries()) {
          const updatedStock = await tx.product.updateMany({
            where: { id: productId, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
          });
          if (updatedStock.count === 0) {
            // Payment was already captured; clamp stock to 0 and flag in logs for manual fulfillment review.
            console.warn(`[Inventory] Order ${orderId} paid after stock dropped below ${quantity} for product ${productId}`);
            await tx.product.updateMany({
              where: { id: productId },
              data: { stock: 0 },
            });
          }
        }
      }

      const confirmed = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          stockDeducted: true,
          ...(paymentIntentId ? { paymentIntentId } : {}),
        },
        include: ORDER_INCLUDE,
      });

      await clearUserCartTx(tx, order.userId);
      return confirmed;
    });

    return toOrder(updated);
  },

  /**
   * Updates orderStatus and/or paymentStatus (admin action).
   * Automatically restores inventory if an order with deducted stock is cancelled.
   */
  async updateStatus(orderId, { orderStatus, paymentStatus }) {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });
      if (!order) return null;

      const nextOrderStatus = orderStatus ? orderStatus.toUpperCase() : order.orderStatus;
      const nextPaymentStatus = paymentStatus ? paymentStatus.toUpperCase() : order.paymentStatus;
      let nextStockDeducted = order.stockDeducted;

      // Restock once when transitioning into CANCELLED
      if (nextOrderStatus === 'CANCELLED' && order.orderStatus !== 'CANCELLED' && order.stockDeducted) {
        const productTotals = aggregateByProduct(order.items);
        for (const [productId, { quantity }] of productTotals.entries()) {
          await tx.product.updateMany({
            where: { id: productId },
            data: { stock: { increment: quantity } },
          });
        }
        nextStockDeducted = false;
      }

      return tx.order.update({
        where: { id: orderId },
        data: {
          orderStatus: nextOrderStatus,
          paymentStatus: nextPaymentStatus,
          stockDeducted: nextStockDeducted,
        },
        include: ORDER_INCLUDE,
      });
    });

    return toOrder(updated);
  },

  async update(id, updates) {
    const order = await prisma.order.update({
      where: { id },
      data: toEnumUpdates(updates),
      include: ORDER_INCLUDE,
    });
    return toOrder(order);
  },
};

module.exports = orderRepository;
