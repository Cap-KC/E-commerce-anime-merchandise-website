// ============================================================================
// src/app.js
//
// Production-hardened Express application: security headers (helmet),
// rate limiting, strict CORS, body size limits, DB-backed health check,
// and feature routes.
// ============================================================================
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const { ALLOWED_ORIGINS, IS_PRODUCTION } = require('./config/env');
const prisma = require('./config/prismaClient');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// Trust first reverse proxy (Render, Railway, Cloudflare, Nginx) so rate
// limiting and secure cookies see the real client IP & HTTPS protocol.
app.set('trust proxy', 1);

// Hide Express fingerprint header
app.disable('x-powered-by');

// --- Security headers ------------------------------------------------------
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// --- Request logging -------------------------------------------------------
app.use(morgan(IS_PRODUCTION ? 'combined' : 'dev'));

// --- Strict CORS -----------------------------------------------------------
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server calls (Stripe webhooks, health checks, curl)
      // that don't send an Origin header.
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    },
    credentials: true,
  })
);

// --- Stripe webhook RAW body (must run BEFORE express.json) ----------------
app.use('/api/payments/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }));

// --- JSON body parser with size limit to prevent payload-flood DoS ---------
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// --- Rate limiting ---------------------------------------------------------
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/payments/stripe/webhook' || req.path === '/health',
  message: { success: false, message: 'Too many requests. Please try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
});

const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/stripe/webhook',
  message: { success: false, message: 'Too many checkout requests. Please wait a moment and try again.' },
});

app.use('/api', apiLimiter);

// --- Health check (verifies DB connectivity for load balancers) ------------
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      message: 'Anime store API is running.',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[HealthCheck] Database check failed:', err);
    res.status(503).json({
      success: false,
      message: 'Service unavailable: database connection failed.',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// --- Feature routes --------------------------------------------------------
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', checkoutLimiter, orderRoutes);
app.use('/api/payments', checkoutLimiter, paymentRoutes);

// --- Error handling (must be registered LAST) ------------------------------
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
