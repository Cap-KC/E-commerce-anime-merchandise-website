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
- **Payments (COD-Only Launch Mode)** — Runs in **Cash on Delivery (COD) only** mode by default (`COD_ONLY_MODE=true`). Stripe and PayPal integrations remain ready to re-enable later by setting `COD_ONLY_MODE=false` with live keys
- **Order Notifications (Email & WhatsApp)** — Automatically sends detailed order summaries (products, variants, quantities, prices, shipping address, and totals) to both the **admin** and the **customer** via SMTP Email (Nodemailer) and WhatsApp (Meta WhatsApp Cloud API or Twilio WhatsApp API)
- **Admin Dashboard** — Product CRUD + full Order Management (update fulfillment status, mark COD orders as paid, cancel & restock)

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env       # Set DATABASE_URL, JWT_SECRET, SMTP, and WhatsApp keys
npx prisma migrate deploy  # Creates the MySQL tables
npm run seed               # Seeds sample products + dev admin account
npm run dev                # Starts API at http://localhost:5000
```

To verify your Email & WhatsApp notification credentials at any time:

```bash
cd backend
npm run test:notifications
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env       # Configure VITE_API_URL
npm run dev                # Starts storefront at http://localhost:5173
```

## Production Deployment Checklist

1. **Database**: Provision managed MySQL (e.g., Railway, Aiven, TiDB Cloud, AWS RDS) and run `npx prisma migrate deploy`.
2. **Backend (`backend/`)** (Render / Railway / Fly.io):
   - Set `NODE_ENV=production`
   - Set `DATABASE_URL` to your production MySQL connection string
   - Set a strong 32+ char `JWT_SECRET`
   - Set `CLIENT_URL` to your frontend domain(s), comma-separated (e.g. `https://yourdomain.com,https://www.yourdomain.com`)
   - Keep `COD_ONLY_MODE=true` for Cash on Delivery only (set `COD_ONLY_MODE=false` + Stripe/PayPal keys later when enabling online payments)
   - Configure SMTP email vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`)
   - Configure WhatsApp vars (`WHATSAPP_PROVIDER=meta` or `twilio`, `ADMIN_WHATSAPP_NUMBER`, `DEFAULT_PHONE_COUNTRY_CODE`, plus provider credentials)
   - If seeding an admin account in production, provide strong `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars
3. **Frontend (`frontend/`)** (Vercel / Netlify / Cloudflare Pages):
   - Set `VITE_API_URL=https://your-api-domain/api`
   - SPA fallback configs are included (`frontend/vercel.json` and `frontend/public/_redirects`)
