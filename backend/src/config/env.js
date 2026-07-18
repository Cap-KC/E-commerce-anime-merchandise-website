// ============================================================================
// src/config/env.js
//
// This file loads the variables from the ".env" file (using the "dotenv"
// package) and re-exports them from one place. This way, the rest of the
// app never has to read "process.env" directly - it just imports this file.
// That makes it easy to see, at a glance, every setting the app depends on.
// ============================================================================

// "dotenv" reads the ".env" file in the project root and copies its
// key=value pairs into process.env (Node's built-in environment object).
require('dotenv').config();

module.exports = {
  // The port our Express server will listen on
  PORT: process.env.PORT || 5000,

  // The frontend's URL - used for CORS (Cross-Origin Resource Sharing) so
  // that only our own frontend is allowed to call this API from a browser.
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',

  // --- Authentication -------------------------------------------------
  JWT_SECRET: process.env.JWT_SECRET || 'dev_only_secret_change_me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // --- Stripe -----------------------------------------------------------
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || '',
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || '',

  // --- PayPal -------------------------------------------------------------
  PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID || '',
  PAYPAL_CLIENT_SECRET: process.env.PAYPAL_CLIENT_SECRET || '',
  PAYPAL_ENV: process.env.PAYPAL_ENV || 'sandbox',

  // Handy boolean so other files can check "are we in production?"
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
};
