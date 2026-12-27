# True Warrior Merch — Anime Merchandise E-Commerce Platform

A full-stack anime merchandise storefront built with React + Vite + Tailwind CSS and a Node.js + Express + Prisma + MySQL backend.

```
├── backend/    Node.js + Express + Prisma (MySQL) API
└── frontend/   React + Vite + Tailwind CSS storefront
```

## Features

- **Authentication & Security** — JWT auth (Bearer + `HttpOnly` cookie), bcrypt (12 rounds), `helmet` headers, rate limiting, strict CORS, body size limits, and fail-fast production env checks
- **Catalog & Search** — MySQL-backed catalog, DB-level sorting + pagination, live debounced search, and variant/scale selection
- **Cart & Inventory Protection** — Per-variant `(productId, scale)` cart items, real-time stock checks, atomic Prisma transactions to prevent overselling, and automatic restocking on admin cancellation
- **Payments** — **Cash on Delivery (COD)**, **Stripe** (cards, Apple Pay, Google Pay, Klarna, Affirm with signed webhooks), and **PayPal** (with order-ID and amount verification)
- **Admin Dashboard** — Product CRUD + full Order Management (update fulfillment status, mark COD orders as paid, cancel & restock)

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env       # Set DATABASE_URL, JWT_SECRET, and optional Stripe/PayPal keys
npx prisma migrate deploy  # Creates the MySQL tables
npm run seed               # Seeds sample products + dev admin account
npm run dev                # Starts API at http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env       # Configure VITE_API_URL and optional Stripe/PayPal public keys
npm run dev                # Starts storefront at http://localhost:5173
```

## Production Deployment Checklist

1. **Database**: Provision managed MySQL (e.g., Railway, Aiven, TiDB Cloud, AWS RDS) and run `npx prisma migrate deploy`.
2. **Backend (`backend/`)** (Render / Railway / Fly.io):
   - Set `NODE_ENV=production`
   - Set `DATABASE_URL` to your production MySQL connection string
   - Set a strong 32+ char `JWT_SECRET`
   - Set `CLIENT_URL` to your frontend domain(s), comma-separated (e.g. `https://yourdomain.com,https://www.yourdomain.com`)
   - Configure `COD_ENABLED=true`, `COD_FEE`, `COD_MAX_AMOUNT`, and `TAX_RATE` as needed
   - For online payments, set live `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, and `PAYPAL_ENV=live`
   - Configure your Stripe webhook endpoint to `https://your-api-domain/api/payments/stripe/webhook` for `payment_intent.succeeded`, `payment_intent.payment_failed`, and `charge.refunded`
   - If seeding an admin account in production, provide strong `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars
3. **Frontend (`frontend/`)** (Vercel / Netlify / Cloudflare Pages):
   - Set `VITE_API_URL=https://your-api-domain/api`
   - Optionally set `VITE_STRIPE_PUBLISHABLE_KEY` (`pk_live_...`) and `VITE_PAYPAL_CLIENT_ID`
   - SPA fallback configs are included (`frontend/vercel.json` and `frontend/public/_redirects`)
