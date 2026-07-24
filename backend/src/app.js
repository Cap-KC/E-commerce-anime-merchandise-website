// ============================================================================
// src/app.js
//
// This file builds the Express application: it sets up global middleware
// (CORS, JSON body parsing, logging) and mounts every route file under its
// "/api/..." path. server.js (in the project root) is what actually starts
// this app listening on a port.
// ============================================================================
<<<<<<< HEAD

const express = require('express');
=======
// MUST be line 1 before any other imports!
require("dotenv").config(); 

const express = require("express");
// ... rest of your code
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const { CLIENT_URL } = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// --- Global middleware -----------------------------------------------------

// Logs every incoming request to the console (method, path, status, time) -
// very handy while developing so you can see what the frontend is calling.
app.use(morgan('dev'));

// CORS = Cross-Origin Resource Sharing. Browsers block a webpage from
// calling an API on a different origin (domain+port) unless that API
// explicitly allows it. Our frontend runs on a different port than this
// backend, so we allow just that one origin, and allow cookies/auth
// headers to be sent ("credentials: true").
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

// ⚠️ IMPORTANT: the Stripe webhook route needs the RAW (un-parsed) request
// body to verify Stripe's signature, so we register a raw-body parser for
// ONLY that one path, BEFORE the general express.json() parser below would
// otherwise consume the body first.
app.use('/api/payments/stripe/webhook', express.raw({ type: 'application/json' }));

// Parses incoming JSON request bodies into req.body for every other route.
app.use(express.json());

// Parses cookies into req.cookies (not required for the header-based JWT
// approach used here, but included so it's ready if you switch to
// httpOnly-cookie-based auth later, which is even more secure).
app.use(cookieParser());

// --- Health check ------------------------------------------------------
// Simple endpoint to confirm the server is alive - useful for uptime
// monitors and for quickly checking the backend is running in the browser.
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Anime store API is running.', timestamp: new Date().toISOString() });
});

// --- Feature routes ------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);

// --- Error handling (must be registered LAST) -----------------------------
app.use(notFoundHandler); // catches any request that didn't match a route above
app.use(errorHandler); // catches every error thrown/passed via next(err)

module.exports = app;
