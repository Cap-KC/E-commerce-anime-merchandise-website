// ============================================================================
// src/controllers/cartController.js
//
// Manages the logged-in user's shopping cart. The cart stores only
// { productId, quantity, scale } - we always look up the CURRENT price and
// details from the product catalog rather than trusting numbers sent by
// the browser, so a user can't tamper with prices by editing requests.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const cartRepository = require('../repositories/cartRepository');
const productRepository = require('../repositories/productRepository');

/**
 * Turns the raw cart ({ productId, quantity }) into a "populated" cart
 * that includes each product's current name/price/image, plus computed
 * totals. This is what we actually send back to the frontend.
 */
<<<<<<< HEAD
function populateCart(cart) {
  const items = cart.items
    .map((item) => {
      const product = productRepository.findById(item.productId);
=======
async function populateCart(cart) {
  const populatedItems = await Promise.all(
    cart.items.map(async (item) => {
      const product = await productRepository.findById(item.productId);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
      if (!product) return null; // product was removed from the catalog since being added
      return {
        productId: product.id,
        name: product.name,
        image: product.images?.[0] || product.image,
        price: product.price,
        scale: item.scale || null,
        quantity: item.quantity,
        lineTotal: Math.round(product.price * item.quantity * 100) / 100,
      };
    })
<<<<<<< HEAD
    .filter(Boolean);

=======
  );

  const items = populatedItems.filter(Boolean);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  const subtotal = Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;

  return { items, subtotal, itemCount: items.reduce((sum, item) => sum + item.quantity, 0) };
}

/** GET /api/cart */
const getCart = asyncHandler(async (req, res) => {
<<<<<<< HEAD
  const cart = cartRepository.getOrCreateCart(req.user.id);
  res.json({ success: true, data: populateCart(cart) });
=======
  const cart = await cartRepository.getOrCreateCart(req.user.id);
  res.json({ success: true, data: await populateCart(cart) });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
});

/** POST /api/cart  { productId, quantity, scale } */
const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, scale } = req.body;

  if (!productId || typeof quantity !== 'number' || quantity < 1 || quantity > 5) {
    throw new ApiError(400, 'Please provide a valid productId and a quantity between 1 and 5.');
  }

<<<<<<< HEAD
  const product = productRepository.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  const cart = cartRepository.getOrCreateCart(req.user.id);
=======
  const product = await productRepository.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  const cart = await cartRepository.getOrCreateCart(req.user.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  const existingItem = cart.items.find((item) => item.productId === productId && item.scale === scale);

  let items;
  if (existingItem) {
    items = cart.items.map((item) =>
      item === existingItem ? { ...item, quantity: Math.min(5, item.quantity + quantity) } : item
    );
  } else {
    items = [...cart.items, { productId, quantity, scale: scale || null }];
  }

<<<<<<< HEAD
  const updatedCart = cartRepository.saveItems(req.user.id, items);
  res.status(201).json({ success: true, message: 'Added to cart.', data: populateCart(updatedCart) });
=======
  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.status(201).json({ success: true, message: 'Added to cart.', data: await populateCart(updatedCart) });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
});

/** PUT /api/cart/:productId  { quantity } */
const updateItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  if (typeof quantity !== 'number' || quantity < 1 || quantity > 5) {
    throw new ApiError(400, 'Quantity must be between 1 and 5.');
  }

<<<<<<< HEAD
  const cart = cartRepository.getOrCreateCart(req.user.id);
=======
  const cart = await cartRepository.getOrCreateCart(req.user.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  const itemExists = cart.items.some((item) => item.productId === productId);
  if (!itemExists) throw new ApiError(404, 'That item is not in your cart.');

  const items = cart.items.map((item) => (item.productId === productId ? { ...item, quantity } : item));
<<<<<<< HEAD
  const updatedCart = cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Cart updated.', data: populateCart(updatedCart) });
=======
  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Cart updated.', data: await populateCart(updatedCart) });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
});

/** DELETE /api/cart/:productId */
const removeItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
<<<<<<< HEAD
  const cart = cartRepository.getOrCreateCart(req.user.id);
  const items = cart.items.filter((item) => item.productId !== productId);
  const updatedCart = cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Item removed.', data: populateCart(updatedCart) });
=======
  const cart = await cartRepository.getOrCreateCart(req.user.id);
  const items = cart.items.filter((item) => item.productId !== productId);
  const updatedCart = await cartRepository.saveItems(req.user.id, items);
  res.json({ success: true, message: 'Item removed.', data: await populateCart(updatedCart) });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
});

/** DELETE /api/cart */
const clearCart = asyncHandler(async (req, res) => {
<<<<<<< HEAD
  const updatedCart = cartRepository.saveItems(req.user.id, []);
  res.json({ success: true, message: 'Cart cleared.', data: populateCart(updatedCart) });
=======
  const updatedCart = await cartRepository.saveItems(req.user.id, []);
  res.json({ success: true, message: 'Cart cleared.', data: await populateCart(updatedCart) });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, populateCart };
