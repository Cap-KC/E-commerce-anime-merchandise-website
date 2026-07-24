// ============================================================================
// src/repositories/cartRepository.js
//
// Each user has exactly one Cart row (see the `@unique` on Cart.userId in
// prisma/schema.prisma), with CartItem rows underneath it - one per
// { productId, scale } combination. cartController.js populates these raw
// items with live product data before sending them to the frontend.
// ============================================================================

const prisma = require('../config/prismaClient');

/** Shapes a Prisma Cart (with items included) into the raw { id, userId, items } the controller expects. */
function toRawCart(cart) {
  return {
    id: cart.id,
    userId: cart.userId,
    items: cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      scale: item.scale,
    })),
    updatedAt: cart.updatedAt,
  };
}

async function getOrCreateCart(userId) {
  const cart = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: { items: true },
  });
  return toRawCart(cart);
}

const cartRepository = {
  getOrCreateCart,

  /** Replace the entire items array for a user's cart (used by add/update/remove/clear). */
  async saveItems(userId, items) {
    const cart = await prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });

    // Replace-all is simplest and safest here: the cart is small (a
    // handful of line items), and this guarantees the stored rows exactly
    // match what the controller decided the cart should contain.
    const updatedCart = await prisma.$transaction(async (tx) => {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      if (items.length > 0) {
        await tx.cartItem.createMany({
          data: items.map((item) => ({
            cartId: cart.id,
            productId: item.productId,
            quantity: item.quantity,
            scale: item.scale || null,
          })),
        });
      }
      return tx.cart.update({
        where: { id: cart.id },
        data: { updatedAt: new Date() },
        include: { items: true },
      });
    });

    return toRawCart(updatedCart);
  },
};

module.exports = cartRepository;
