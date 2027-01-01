// ============================================================================
// src/routes/orderRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  notifyOrderCustomer,
} = require('../controllers/orderController');
const { validateShippingAddress } = require('../middleware/validators');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth);

// --- Admin-only routes (declared before "/:id" so "admin" isn't read as an id) ---
router.get('/admin/all', requireAdmin, getAllOrders);
router.put('/:id/status', requireAdmin, updateOrderStatus);
router.post('/:id/notify', requireAdmin, notifyOrderCustomer);

// --- Customer routes ---
router.post('/', validateShippingAddress, createOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;
