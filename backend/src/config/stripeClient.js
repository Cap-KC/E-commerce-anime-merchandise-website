// ============================================================================
// src/config/stripeClient.js
//
// Creates one shared Stripe SDK instance using our secret key, so every
// file that needs to talk to Stripe imports this instead of creating a
// new client each time.
// ============================================================================

const Stripe = require('stripe');
const { STRIPE_SECRET_KEY } = require('./env');

if (!STRIPE_SECRET_KEY) {
  // We warn instead of crashing so the rest of the app (auth, cart,
  // search...) still works even before Stripe keys are configured.
  console.warn(
    '⚠️  STRIPE_SECRET_KEY is not set. Payment endpoints will fail until you add it to backend/.env'
  );
}

const stripe = new Stripe(STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2024-06-20',
});

module.exports = stripe;
