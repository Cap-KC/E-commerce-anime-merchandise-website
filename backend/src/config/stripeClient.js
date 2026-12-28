// ============================================================================
// src/config/stripeClient.js
// ============================================================================

const Stripe = require('stripe');
const { STRIPE_SECRET_KEY, STRIPE_ENABLED, COD_ONLY_MODE } = require('./env');

if (!COD_ONLY_MODE && !STRIPE_ENABLED) {
  console.warn(
    '⚠️  STRIPE_SECRET_KEY is not configured. Stripe payments are disabled until a valid key is set in backend/.env'
  );
}

const stripe = STRIPE_ENABLED
  ? new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' })
  : null;

module.exports = stripe;
