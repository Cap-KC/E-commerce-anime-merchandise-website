// ============================================================================
// src/routes/paymentRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  createStripePaymentIntent,
  stripeWebhook,
  getPaymentStatus,
  createPaypalOrder,
  capturePaypalOrder,
  chargeMockPayment, // 1. Imported local mock charge controller
} = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');

// Stripe webhook - no auth (verified via cryptographic signature inside controller)
router.post('/stripe/webhook', stripeWebhook);

// Local Sandbox Mock Payment Endpoint
router.post('/charge', requireAuth, chargeMockPayment); // 2. Added route handler

// Production Gateway Routes (Stripe & PayPal)
router.post('/stripe/create-payment-intent', requireAuth, createStripePaymentIntent);
router.get('/stripe/status/:orderId', requireAuth, getPaymentStatus);

router.post('/paypal/create-order', requireAuth, createPaypalOrder);
router.post('/paypal/capture-order', requireAuth, capturePaypalOrder);

module.exports = router;