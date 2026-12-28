// ============================================================================
// src/app/components/StripePaymentForm.tsx
// ============================================================================

import { useState, type FormEvent } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Lock } from "lucide-react";
import { stripePromise } from "../../lib/stripe";

interface StripePaymentFormProps {
  clientSecret: string;
  orderId: string;
  total: number;
  onSuccess: () => void;
}

export function StripePaymentForm({ clientSecret, orderId, total, onSuccess }: StripePaymentFormProps) {
  if (!stripePromise) {
    return (
      <div className="bg-red-500/10 border border-red-500/40 text-red-300 rounded-lg px-4 py-3 text-sm">
        Stripe publishable key is not configured. Please choose another payment method.
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "night",
          variables: {
            colorPrimary: "#FF6B35",
            colorBackground: "#0B0C10",
            colorText: "#FFFFFF",
            borderRadius: "8px",
          },
        },
      }}
    >
      <StripeCheckoutInner orderId={orderId} total={total} onSuccess={onSuccess} />
    </Elements>
  );
}

function StripeCheckoutInner({
  orderId,
  total,
  onSuccess,
}: {
  orderId: string;
  total: number;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/order-confirmation?orderId=${encodeURIComponent(orderId)}`,
      },
      redirect: "if_required",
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
        className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all flex items-center justify-center gap-2"
      >
        <Lock className="w-5 h-5" />
        {isProcessing ? "Processing..." : `Pay $${total.toFixed(2)}`}
      </button>
    </form>
  );
}
