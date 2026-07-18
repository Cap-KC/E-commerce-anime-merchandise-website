// ============================================================================
// src/routes/cartRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const { getCart, addItem, updateItem, removeItem, clearCart } = require('../controllers/cartController');
const { requireAuth } = require('../middleware/auth');

// The cart is tied to a logged-in user, so every route here needs auth.
router.use(requireAuth);

router.get('/', getCart);
router.post('/', addItem);
router.put('/:productId', updateItem);
router.delete('/:productId', removeItem);
router.delete('/', clearCart);

module.exports = router;
