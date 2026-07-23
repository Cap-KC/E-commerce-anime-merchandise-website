// ============================================================================
// src/app/components/StripePaymentForm.tsx
//
// Renders Stripe's "PaymentElement" - a single, all-in-one widget that
// automatically shows the right payment options (card fields, an Apple Pay
// button, Klarna, Affirm, etc.) based on the order amount, currency, and
// whatever you've enabled in your Stripe Dashboard. We never have to build
// separate UI for each payment method ourselves.
// ============================================================================

import { useState, type FormEvent } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { stripePromise } from "../../lib/stripe";

interface StripePaymentFormProps {
  clientSecret: string;
  onSuccess: () => void;
}

export function StripePaymentForm({ clientSecret, onSuccess }: StripePaymentFormProps) {
  return (
    // <Elements> connects everything inside it to this specific PaymentIntent
    // (via clientSecret) and applies our dark theme so it matches the site.
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "night",
          variables: {
            colorPrimary: "#FF6B35",
            colorBackground: "#1F2833",
            colorText: "#FFFFFF",
            borderRadius: "8px",
          },
        },
      }}
    >
      <StripeCheckoutInner onSuccess={onSuccess} />
    </Elements>
  );
}

function StripeCheckoutInner({ onSuccess }: { onSuccess: () => void }) {
  // These two hooks only work INSIDE an <Elements> provider, which is why
  // this inner component exists separately from the wrapper above.
  const stripe = useStripe();
  const elements = useElements();

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return; // Stripe.js hasn't finished loading yet

    setIsProcessing(true);
    setErrorMessage(null);

    // This single call handles cards, Apple Pay, Klarna, Affirm, etc,
    // including any extra redirect steps some of those methods require
    // (e.g. Klarna/Affirm send the customer to approve financing).
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // Where Stripe sends the customer back to after any redirect-based
        // payment methods (Klarna/Affirm) finish their approval flow.
        return_url: `${window.location.origin}/order-confirmation`,
      },
      redirect: "if_required", // stay on this page when no redirect is needed (e.g. plain card)
    });

    if (error) {
      setErrorMessage(error.message || "Payment failed. Please try again.");
      setIsProcessing(false);
      return;
    }

    setIsProcessing(false);
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />

      {errorMessage && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-400 rounded-lg px-4 py-3 text-sm">
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all"
      >
        {isProcessing ? "Processing..." : "Pay Now"}
      </button>
    </form>
  );
}
