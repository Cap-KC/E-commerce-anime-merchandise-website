// ============================================================================
// src/app/components/PaypalButton.tsx
// ============================================================================

import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "../../lib/api";

interface PaypalButtonProps {
  orderId: string;
  onSuccess: () => void;
}

declare global {
  interface Window {
    paypal?: any;
  }
}

const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || "";

export const isPaypalFrontendConfigured =
  Boolean(PAYPAL_CLIENT_ID) && !PAYPAL_CLIENT_ID.includes("your_");

function loadPaypalScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.paypal) return resolve();

    const existing = document.querySelector<HTMLScriptElement>('script[data-paypal-sdk="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load PayPal SDK.")));
      return;
    }

    const script = document.createElement("script");
    script.dataset.paypalSdk = "true";
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(PAYPAL_CLIENT_ID)}&currency=USD&intent=capture`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load PayPal SDK."));
    document.body.appendChild(script);
  });
}

export function PaypalButton({ orderId, onSuccess }: PaypalButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isPaypalFrontendConfigured) return;

    let isCancelled = false;
    setErrorMessage(null);

    loadPaypalScript()
      .then(() => {
        if (isCancelled || !containerRef.current || !window.paypal) return;
        containerRef.current.innerHTML = "";

        window.paypal
          .Buttons({
            style: { color: "gold", shape: "pill", label: "paypal", height: 48 },

            createOrder: async () => {
              setErrorMessage(null);
              const data = await api.post<{ paypalOrderId: string }>("/payments/paypal/create-order", { orderId });
              return data.paypalOrderId;
            },

            onApprove: async (paypalData: { orderID: string }) => {
              try {
                await api.post("/payments/paypal/capture-order", {
                  orderId,
                  paypalOrderId: paypalData.orderID,
                });
                onSuccess();
              } catch (err) {
                setErrorMessage(
                  err instanceof ApiError ? err.message : "Could not capture PayPal payment. Please try again."
                );
              }
            },

            onError: () => {
              setErrorMessage("PayPal encountered an error. Please try again or choose another payment method.");
            },
          })
          .render(containerRef.current);
      })
      .catch(() => {
        if (!isCancelled) {
          setErrorMessage("Could not load PayPal checkout. Please refresh or choose another payment method.");
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [orderId, onSuccess]);

  if (!isPaypalFrontendConfigured) {
    return (
      <p className="text-sm text-[#C5C6C7]">
        PayPal checkout is not configured yet. Please select another payment method.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-400 rounded-lg px-4 py-3 text-sm">
          {errorMessage}
        </div>
      )}
      <div ref={containerRef} />
    </div>
  );
}
