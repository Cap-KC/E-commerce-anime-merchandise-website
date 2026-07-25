# AnimeStore - Anime Merchandise E-Commerce Website

A full-stack e-commerce site for anime merchandise (figures, apparel, accessories),
with a React frontend and a Node.js/Express backend.

```
E-commerce-anime-merchandise-website-main/
├── backend/    Node.js + Express API (auth, cart, orders, payments, search)
└── frontend/   React + Vite storefront
```

## Features

- 🔐 **Authentication** - register/login with JWT, bcrypt-hashed passwords, regex-validated forms
- 🛒 **Cart & Checkout** - server-side cart, shipping address validation, order creation
- 💳 **Payments** - Stripe (cards, Apple Pay, Klarna, Affirm) and PayPal
- 🔍 **Search** - live search bar in the Navbar, powered by a real backend endpoint
- 🗄️ **Database-agnostic** - ships with a zero-setup JSON-file store; swap in MongoDB/Postgres/etc later with no rewrites (see `backend/src/data/README.md`)
- 📝 Every file is commented for beginners - explaining not just _what_ the code does but _why_

## Quick Start

You'll run two servers: the backend API (port 5000) and the frontend (port 5173).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then open .env and fill in your Stripe/PayPal keys
npm run seed               # populates sample products + an admin account
npm run dev                 # starts the API at http://localhost:5000
```

The seed script prints a ready-to-use admin login:
`admin@animestore.test` / `AdminPass123!`

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env       # defaults already point at localhost:5000
npm run dev                 # starts the site at http://localhost:5173
```

Open **http://localhost:5173** in your browser. Register a new account, browse
products, search, add to cart, and check out.

## Configuring Payments

Payments will fail with a clear error until you add real test keys:

1. **Stripe** - create a free account at https://dashboard.stripe.com, grab your
   test **secret** key for `backend/.env` (`STRIPE_SECRET_KEY`) and your test
   **publishable** key for `frontend/.env` (`VITE_STRIPE_PUBLISHABLE_KEY`).
   Turn on Klarna/Affirm under _Settings → Payment methods_ if you want them to
   appear for larger orders.
2. **PayPal** - create a sandbox app at https://developer.paypal.com/dashboard/applications,
   then fill in `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` in `backend/.env` and
   `VITE_PAYPAL_CLIENT_ID` in `frontend/.env`.
3. For the Stripe **webhook** (`STRIPE_WEBHOOK_SECRET`), install the
   [Stripe CLI](https://stripe.com/docs/stripe-cli) and run
   `stripe listen --forward-to localhost:5000/api/payments/stripe/webhook`
   during local development - it will print the webhook secret to use.

Everything else (auth, cart, search, browsing) works immediately without any
payment keys configured.

## Choosing a Real Database Later

This project intentionally ships with a simple JSON-file "database" so it runs
with zero setup. When you're ready to commit to MongoDB, PostgreSQL, or
anything else, read `backend/src/data/README.md` - it explains exactly which
one file to change. None of your routes, controllers, or business logic need
to be rewritten.

## Project Structure Highlights

```
backend/
  server.js                  Entry point
  src/
    app.js                   Express app setup (middleware + routes)
    config/                  Env vars, Stripe client, PayPal client
    data/                    The swappable "database" layer (see its README)
    repositories/            Only place that talks to the database
    controllers/              Request handlers (business logic)
    routes/                    URL → controller wiring
    middleware/                Auth guard, error handler, regex validators
    utils/                     Regex patterns, JWT helpers, error classes

frontend/
  src/
    lib/api.ts                Fetch wrapper that talks to the backend
    lib/validation.ts         Client-side regex validation (mirrors backend)
    context/                   AuthContext + CartContext (global state)
    app/pages/                  Every page (Home, Login, Cart, Checkout, ...)
    app/components/             Navbar, Footer, Stripe/PayPal payment widgets
```
