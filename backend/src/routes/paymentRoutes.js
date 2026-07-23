// ============================================================================
// src/routes/paymentRoutes.js
//
// NOTE: the Stripe webhook route ("/stripe/webhook") is intentionally NOT
// behind requireAuth, because Stripe's own servers call it directly - there
// is no logged-in browser session involved. Its security instead comes
// from verifying Stripe's cryptographic signature inside the controller.
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  createStripePaymentIntent,
  stripeWebhook,
  getPaymentStatus,
  createPaypalOrder,
  capturePaypalOrder,
} = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');

// Stripe webhook - no auth (see note above). Raw-body parsing for this
// exact path is configured in src/app.js, BEFORE the global JSON parser.
router.post('/stripe/webhook', stripeWebhook);

// Everything else requires a logged-in customer
router.post('/stripe/create-payment-intent', requireAuth, createStripePaymentIntent);
router.get('/stripe/status/:orderId', requireAuth, getPaymentStatus);

router.post('/paypal/create-order', requireAuth, createPaypalOrder);
router.post('/paypal/capture-order', requireAuth, capturePaypalOrder);

module.exports = router;
