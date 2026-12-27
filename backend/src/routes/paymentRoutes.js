// ============================================================================
// src/routes/paymentRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  getPaymentConfig,
  createStripePaymentIntent,
  stripeWebhook,
  getPaymentStatus,
  createPaypalOrder,
  capturePaypalOrder,
} = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');

// Public checkout configuration (active gateways, shipping/COD rules)
router.get('/config', getPaymentConfig);

// Stripe webhook - verified cryptographically inside controller
router.post('/stripe/webhook', stripeWebhook);

// Production Gateway Routes (Stripe & PayPal)
router.post('/stripe/create-payment-intent', requireAuth, createStripePaymentIntent);
router.get('/stripe/status/:orderId', requireAuth, getPaymentStatus);

router.post('/paypal/create-order', requireAuth, createPaypalOrder);
router.post('/paypal/capture-order', requireAuth, capturePaypalOrder);

module.exports = router;
