// ============================================================================
// src/repositories/cartRepository.js
//
// Each user has exactly one cart. We store it as one record per user in the
// "carts" collection, shaped like: { id, userId, items: [{ productId, quantity, scale }] }
// ============================================================================

const { v4: uuidv4 } = require('uuid');
const database = require('../data/database');

const COLLECTION = 'carts';

function getOrCreateCart(userId) {
  let cart = database.findOne(COLLECTION, { userId });
  if (!cart) {
    cart = { id: uuidv4(), userId, items: [], updatedAt: new Date().toISOString() };
    database.insert(COLLECTION, cart);
  }
  return cart;
}

const cartRepository = {
  getOrCreateCart,

  /** Replace the entire items array for a user's cart (used by add/update/remove/clear). */
  saveItems(userId, items) {
    const cart = getOrCreateCart(userId);
    return database.updateById(COLLECTION, cart.id, {
      items,
      updatedAt: new Date().toISOString(),
    });
  },
};

module.exports = cartRepository;
