// ============================================================================
// src/lib/stripe.ts
//
// Loads Stripe.js ONCE and shares that single instance across the app.
// Stripe.js is the library that securely renders the card/Apple Pay/
// Klarna/Affirm input fields WITHOUT that sensitive payment data ever
// passing through our own server - it talks straight to Stripe.
// ============================================================================

import { loadStripe } from "@stripe/stripe-js";

// This is the PUBLISHABLE key - safe to expose in frontend code. Never put
// your Stripe SECRET key here; that one only ever lives in the backend's
// .env file.
const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "";

export const stripePromise = loadStripe(publishableKey);
