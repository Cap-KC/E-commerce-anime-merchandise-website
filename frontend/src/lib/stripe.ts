// ============================================================================
// src/lib/stripe.ts
// ============================================================================

import { loadStripe, type Stripe } from "@stripe/stripe-js";

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "";

export const isStripeFrontendConfigured =
  Boolean(publishableKey) &&
  publishableKey.startsWith("pk_") &&
  !publishableKey.includes("your_");

export const stripePromise: Promise<Stripe | null> | null = isStripeFrontendConfigured
  ? loadStripe(publishableKey)
  : null;
