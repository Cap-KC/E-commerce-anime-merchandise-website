// ============================================================================
// src/app/components/PaypalButton.tsx
//
// Renders PayPal's official "Smart Payment Buttons". Instead of adding a
// whole extra npm package for this, we load PayPal's own JS SDK directly
// from their CDN (this is exactly what PayPal's own docs recommend) and
// use the global `window.paypal` object it creates.
// ============================================================================

import { useEffect, useRef } from "react";
import { api } from "../../lib/api";

interface PaypalButtonProps {
  orderId: string; // our OWN order id (from POST /api/orders)
  onSuccess: () => void;
}

// Extend the Window type so TypeScript knows about the "paypal" global
// that PayPal's SDK script attaches once it loads.
declare global {
  interface Window {
    paypal?: any;
  }
}

const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || "";

/** Loads the PayPal SDK <script> tag once, and reuses it on future renders. */
function loadPaypalScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.paypal) return resolve(); // already loaded

    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=USD&intent=capture`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load PayPal SDK."));
    document.body.appendChild(script);
  });
}

export function PaypalButton({ orderId, onSuccess }: PaypalButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isCancelled = false;

    loadPaypalScript().then(() => {
      if (isCancelled || !containerRef.current || !window.paypal) return;

      // Make sure we don't render duplicate buttons if this effect re-runs
      containerRef.current.innerHTML = "";

      window.paypal
        .Buttons({
          style: { color: "gold", shape: "pill", label: "paypal", height: 48 },

          // Called when the customer clicks the PayPal button - we ask OUR
          // backend to create the matching PayPal order (this keeps the
          // real dollar amount server-side, not trusted from the browser).
          createOrder: async () => {
            const data = await api.post<{ paypalOrderId: string }>("/payments/paypal/create-order", { orderId });
            return data.paypalOrderId;
          },

          // Called after the customer approves the payment in the PayPal
          // popup - we tell our backend to actually capture (charge) it.
          onApprove: async (paypalData: { orderID: string }) => {
            await api.post("/payments/paypal/capture-order", {
              orderId,
              paypalOrderId: paypalData.orderID,
            });
            onSuccess();
          },
        })
        .render(containerRef.current);
    });

    return () => {
      isCancelled = true;
    };
  }, [orderId, onSuccess]);

  if (!PAYPAL_CLIENT_ID) {
    return (
      <p className="text-sm text-[#C5C6C7]">
        PayPal checkout isn't configured yet - add VITE_PAYPAL_CLIENT_ID to frontend/.env.
      </p>
    );
  }

  return <div ref={containerRef} />;
}
