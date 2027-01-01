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
  if (
    !JWT_SECRET ||
    JWT_SECRET === 'dev_only_secret_change_me' ||
    JWT_SECRET === 'change_this_to_a_long_random_secret_string' ||
    JWT_SECRET.length < 32
  ) {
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

function parseList(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const isRealValue = (val, requiredPrefix) =>
  Boolean(val) &&
  !String(val).includes('your_') &&
  !String(val).includes('placeholder') &&
  (!requiredPrefix || String(val).startsWith(requiredPrefix));

// --- Payment mode -----------------------------------------------------------
// Default to COD-only mode for initial launch so only Cash on Delivery is shown
// and accepted. Set COD_ONLY_MODE=false later when you are ready to turn on
// Stripe / PayPal online payments.
const COD_ONLY_MODE = process.env.COD_ONLY_MODE !== 'false';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';

const STRIPE_ENABLED = !COD_ONLY_MODE && isRealValue(STRIPE_SECRET_KEY, 'sk_');
const PAYPAL_ENABLED =
  !COD_ONLY_MODE && isRealValue(PAYPAL_CLIENT_ID) && isRealValue(PAYPAL_CLIENT_SECRET);
const COD_ENABLED = COD_ONLY_MODE ? true : process.env.COD_ENABLED !== 'false';

// --- Email (SMTP via Nodemailer) --------------------------------------------
const SMTP_HOST = (process.env.SMTP_HOST || '').trim();
const SMTP_PORT = parseNumber(process.env.SMTP_PORT, 587);
const SMTP_SECURE = process.env.SMTP_SECURE === 'true' || SMTP_PORT === 465;
const SMTP_USER = (process.env.SMTP_USER || '').trim();
const SMTP_PASS = (process.env.SMTP_PASS || '').trim();
const EMAIL_FROM = (process.env.EMAIL_FROM || '').trim() || SMTP_USER;
const ADMIN_NOTIFICATION_EMAILS = parseList(
  process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || SMTP_USER
).filter((addr) => isRealValue(addr));

const EMAIL_ENABLED =
  process.env.EMAIL_NOTIFICATIONS_ENABLED !== 'false' &&
  isRealValue(SMTP_HOST) &&
  isRealValue(SMTP_USER) &&
  isRealValue(SMTP_PASS);

// --- WhatsApp (Meta Cloud API or Twilio WhatsApp API) -----------------------
const RAW_WHATSAPP_PROVIDER = (process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
const WHATSAPP_META_ACCESS_TOKEN = (process.env.WHATSAPP_META_ACCESS_TOKEN || '').trim();
const WHATSAPP_META_PHONE_NUMBER_ID = (process.env.WHATSAPP_META_PHONE_NUMBER_ID || '').trim();
const WHATSAPP_META_API_VERSION = (process.env.WHATSAPP_META_API_VERSION || 'v21.0').trim();
const WHATSAPP_META_CUSTOMER_TEMPLATE = (process.env.WHATSAPP_META_CUSTOMER_TEMPLATE || '').trim();
const WHATSAPP_META_ADMIN_TEMPLATE = (process.env.WHATSAPP_META_ADMIN_TEMPLATE || '').trim();
const WHATSAPP_META_STATUS_UPDATE_TEMPLATE = (
  process.env.WHATSAPP_META_STATUS_UPDATE_TEMPLATE || ''
).trim();
const WHATSAPP_META_TEMPLATE_LANG = (process.env.WHATSAPP_META_TEMPLATE_LANG || 'en_US').trim();

const TWILIO_ACCOUNT_SID = (process.env.TWILIO_ACCOUNT_SID || '').trim();
const TWILIO_AUTH_TOKEN = (process.env.TWILIO_AUTH_TOKEN || '').trim();
const TWILIO_WHATSAPP_FROM = (process.env.TWILIO_WHATSAPP_FROM || '').trim();

const META_READY =
  isRealValue(WHATSAPP_META_ACCESS_TOKEN) && isRealValue(WHATSAPP_META_PHONE_NUMBER_ID);
const TWILIO_READY =
  isRealValue(TWILIO_ACCOUNT_SID, 'AC') &&
  isRealValue(TWILIO_AUTH_TOKEN) &&
  isRealValue(TWILIO_WHATSAPP_FROM);

let WHATSAPP_PROVIDER = 'disabled';
if (RAW_WHATSAPP_PROVIDER === 'meta') {
  WHATSAPP_PROVIDER = META_READY ? 'meta' : 'disabled';
} else if (RAW_WHATSAPP_PROVIDER === 'twilio') {
  WHATSAPP_PROVIDER = TWILIO_READY ? 'twilio' : 'disabled';
} else if (RAW_WHATSAPP_PROVIDER !== 'disabled') {
  // Auto-detect when WHATSAPP_PROVIDER is omitted
  if (META_READY) WHATSAPP_PROVIDER = 'meta';
  else if (TWILIO_READY) WHATSAPP_PROVIDER = 'twilio';
}

const WHATSAPP_ENABLED = WHATSAPP_PROVIDER !== 'disabled';
const ADMIN_WHATSAPP_NUMBERS = parseList(process.env.ADMIN_WHATSAPP_NUMBER).filter((n) =>
  isRealValue(n)
);
const DEFAULT_PHONE_COUNTRY_CODE = (process.env.DEFAULT_PHONE_COUNTRY_CODE || '').trim();
const RAW_STORE_WHATSAPP = (process.env.STORE_WHATSAPP_NUMBER || ADMIN_WHATSAPP_NUMBERS[0] || '').trim();
const STORE_WHATSAPP_NUMBER = isRealValue(RAW_STORE_WHATSAPP)
  ? RAW_STORE_WHATSAPP.replace(/\D/g, '')
  : '';

module.exports = {
  STORE_NAME: (process.env.STORE_NAME || 'True Warrior Merch').trim(),
  PORT: parseNumber(process.env.PORT, 5000),
  CLIENT_URL: ALLOWED_ORIGINS[0] || 'http://localhost:5173',
  ALLOWED_ORIGINS,

  // --- Authentication -------------------------------------------------
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  AUTH_COOKIE_NAME: 'animestore_token',

  // --- Payments ---------------------------------------------------------
  COD_ONLY_MODE,
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  STRIPE_ENABLED,
  PAYPAL_CLIENT_ID,
  PAYPAL_CLIENT_SECRET,
  PAYPAL_ENV: process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox',
  PAYPAL_ENABLED,
  COD_ENABLED,
  COD_FEE: parseNumber(process.env.COD_FEE, 0),
  COD_MAX_AMOUNT: parseNumber(process.env.COD_MAX_AMOUNT, 0),

  // --- Store pricing rules ----------------------------------------------
  FREE_SHIPPING_THRESHOLD: parseNumber(process.env.FREE_SHIPPING_THRESHOLD, 75),
  FLAT_SHIPPING_RATE: parseNumber(process.env.FLAT_SHIPPING_RATE, 9.99),
  TAX_RATE: parseNumber(process.env.TAX_RATE, 0),

  // --- Email Notifications ----------------------------------------------
  EMAIL_ENABLED,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM,
  ADMIN_NOTIFICATION_EMAILS,

  // --- WhatsApp Notifications -------------------------------------------
  WHATSAPP_ENABLED,
  WHATSAPP_PROVIDER,
  ADMIN_WHATSAPP_NUMBERS,
  STORE_WHATSAPP_NUMBER,
  DEFAULT_PHONE_COUNTRY_CODE,
  WHATSAPP_META_ACCESS_TOKEN,
  WHATSAPP_META_PHONE_NUMBER_ID,
  WHATSAPP_META_API_VERSION,
  WHATSAPP_META_CUSTOMER_TEMPLATE,
  WHATSAPP_META_ADMIN_TEMPLATE,
  WHATSAPP_META_STATUS_UPDATE_TEMPLATE,
  WHATSAPP_META_TEMPLATE_LANG,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_WHATSAPP_FROM,

  IS_PRODUCTION,
};