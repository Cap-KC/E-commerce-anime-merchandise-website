// ============================================================================
// src/config/env.js
//
// Centralizes environment configuration and enforces fail-fast validation
// in production so the server never boots with insecure default secrets.
// ============================================================================

require('dotenv').config();

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const RAW_CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = RAW_CLIENT_URL.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const JWT_SECRET = process.env.JWT_SECRET || (IS_PRODUCTION ? '' : 'dev_only_secret_change_me');
const DATABASE_URL = process.env.DATABASE_URL || '';

if (IS_PRODUCTION) {
  const missing = [];
  if (!JWT_SECRET || JWT_SECRET === 'dev_only_secret_change_me' || JWT_SECRET === 'change_this_to_a_long_random_secret_string' || JWT_SECRET.length < 32) {
    missing.push('JWT_SECRET (must be a strong random string of at least 32 characters)');
  }
  if (!DATABASE_URL) {
    missing.push('DATABASE_URL');
  }
  if (!process.env.CLIENT_URL) {
    missing.push('CLIENT_URL');
  }
  if (missing.length > 0) {
    throw new Error(
      `FATAL: Missing or insecure production environment variables:\n  - ${missing.join('\n  - ')}`
    );
  }
}

function parseNumber(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';

const isRealKey = (val, placeholderPrefix) =>
  Boolean(val) && !val.includes('your_') && !val.includes('placeholder') && (!placeholderPrefix || val.startsWith(placeholderPrefix));

module.exports = {
  PORT: parseNumber(process.env.PORT, 5000),
  CLIENT_URL: ALLOWED_ORIGINS[0] || 'http://localhost:5173',
  ALLOWED_ORIGINS,

  // --- Authentication -------------------------------------------------
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  AUTH_COOKIE_NAME: 'animestore_token',

  // --- Stripe -----------------------------------------------------------
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  STRIPE_ENABLED: isRealKey(STRIPE_SECRET_KEY, 'sk_'),

  // --- PayPal -------------------------------------------------------------
  PAYPAL_CLIENT_ID,
  PAYPAL_CLIENT_SECRET,
  PAYPAL_ENV: process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
  PAYPAL_ENABLED: isRealKey(PAYPAL_CLIENT_ID) && isRealKey(PAYPAL_CLIENT_SECRET),

  // --- Cash on Delivery (COD) -------------------------------------------
  COD_ENABLED: process.env.COD_ENABLED !== 'false',
  COD_FEE: parseNumber(process.env.COD_FEE, 0),
  // Optional maximum order subtotal eligible for Cash on Delivery (0 = unlimited)
  COD_MAX_AMOUNT: parseNumber(process.env.COD_MAX_AMOUNT, 0),

  // --- Store pricing rules ----------------------------------------------
  FREE_SHIPPING_THRESHOLD: parseNumber(process.env.FREE_SHIPPING_THRESHOLD, 75),
  FLAT_SHIPPING_RATE: parseNumber(process.env.FLAT_SHIPPING_RATE, 9.99),
  TAX_RATE: parseNumber(process.env.TAX_RATE, 0),

  IS_PRODUCTION,
};
