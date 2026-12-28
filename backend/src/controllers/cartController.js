// ============================================================================
// src/controllers/cartController.js
//
// Manages the logged-in user's shopping cart with live catalog prices,
// stock validation, and per-(productId, scale) variant handling.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const cartRepository = require('../repositories/cartRepository');
const productRepository = require('../repositories/productRepository');

const MAX_QTY_PER_ITEM = 5;

function normalizeScale(scale) {
  if (scale === undefined || scale === null || String(scale).trim() === '') return null;
  return String(scale).trim();
}

function matchesItem(item, productId, scale) {
  if (item.productId !== productId) return false;
  if (scale === undefined) return true;
  return (item.scale || null) === normalizeScale(scale);
}

async function populateCart(cart) {
  const populatedItems = await Promise.all(
    cart.items.map(async (item) => {
      const product = await productRepository.findById(item.productId);
      if (!product) return null;
      return {
        productId: product.id,
        name: product.name,
        image: product.images?.[0] || '',
        price: product.price,
        stock: product.stock,
        scale: item.scale || null,
        quantity: item.quantity,
        lineTotal: Math.round(product.price * item.quantity * 100) / 100,
      };
    })
  );

  const items = populatedItems.filter(Boolean);
  const subtotal = Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;

  return { items, subtotal, itemCount: items.reduce((sum, item) => sum + item.quantity, 0) };
}

/** GET /api/cart */
const getCart = asyncHandler(async (req, res) => {
  const cart = await cartRepository.getOrCreateCart(req.user.id);
  res.json({ success: true, data: await populateCart(cart) });
});

/** POST /api/cart { productId, quantity, scale } */
const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, scale } = req.body;

  if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) {
    throw new ApiError(400, `Please provide a valid productId and a whole quantity between 1 and ${MAX_QTY_PER_ITEM}.`);
  }

  const product = await productRepository.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (product.stock <= 0) {
    throw new ApiError(400, `"${product.name}" is currently out of stock.`);
  }

  let normalizedScale = normalizeScale(scale);
  if (product.scaleOptions.length > 0) {
    if (!normalizedScale) {
      normalizedScale = product.scaleOptions[0];
    } else if (!product.scaleOptions.includes(normalizedScale)) {
      throw new ApiError(400, `Invalid scale/size option "${normalizedScale}".`);
    }
  }

  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const existingItem = cart.items.find((item) => matchesItem(item, productId, normalizedScale));

  // Total quantity of this product across all scale variants in the cart
  const otherVariantsQty = cart.items
    .filter((item) => item.productId === productId && item !== existingItem)
    .reduce((sum, item) => sum + item.quantity, 0);

  const requestedLineQty = existingItem ? existingItem.quantity + quantity : quantity;
  if (requestedLineQty > MAX_QTY_PER_ITEM) {
    throw new ApiError(400, `You can add at most ${MAX_QTY_PER_ITEM} of this item per order.`);
  }

  if (otherVariantsQty + requestedLineQty > product.stock) {
    throw new ApiError(400, `Only ${product.stock} unit(s) of "${product.name}" are currently in stock.`);
  }

  const items = existingItem
    ? cart.items.map((item) => (item === existingItem ? { ...item, quantity: requestedLineQty } : item))
    : [...cart.items, { productId, quantity: requestedLineQty, scale: normalizedScale }];

  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.status(201).json({ success: true, message: 'Added to cart.', data: await populateCart(updatedCart) });
});

/** PUT /api/cart/:productId { quantity, scale? } */
const updateItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity, scale } = req.body;

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) {
    throw new ApiError(400, `Quantity must be a whole number between 1 and ${MAX_QTY_PER_ITEM}.`);
  }

  const product = await productRepository.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const targetItem = cart.items.find((item) => matchesItem(item, productId, scale));
  if (!targetItem) throw new ApiError(404, 'That item is not in your cart.');

  const otherVariantsQty = cart.items
    .filter((item) => item.productId === productId && item !== targetItem)
    .reduce((sum, item) => sum + item.quantity, 0);

  if (otherVariantsQty + quantity > product.stock) {
    throw new ApiError(400, `Only ${product.stock} unit(s) of "${product.name}" are currently in stock.`);
  }

  const items = cart.items.map((item) => (item === targetItem ? { ...item, quantity } : item));
  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Cart updated.', data: await populateCart(updatedCart) });
});

/** DELETE /api/cart/:productId?scale=... */
const removeItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const scale = req.query.scale !== undefined ? req.query.scale : req.body?.scale;

  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const items = cart.items.filter((item) => !matchesItem(item, productId, scale));
  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Item removed.', data: await populateCart(updatedCart) });
});

/** DELETE /api/cart */
const clearCart = asyncHandler(async (req, res) => {
  const updatedCart = await cartRepository.saveItems(req.user.id, []);
  res.json({ success: true, message: 'Cart cleared.', data: await populateCart(updatedCart) });
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, populateCart };
