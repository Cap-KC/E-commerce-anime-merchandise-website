// ============================================================================
// src/app/pages/OrderConfirmationPage.tsx
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Banknote, CheckCircle, Clock, MessageCircle } from "lucide-react";
import { api } from "../../lib/api";
import { useCart } from "../../context/CartContext";
import type { Order, PaymentConfig } from "../../lib/types";

const PAYMENT_METHOD_LABEL: Record<Order["paymentMethod"], string> = {
  stripe: "Card / Express (Stripe)",
  paypal: "PayPal",
  cod: "Cash on Delivery",
};

function buildWhatsAppOrderUrl(phoneDigits: string, order: Order): string {
  const shortId = order.id.slice(0, 8).toUpperCase();
  const itemsText = order.items
    .map(
      (item) =>
        `• ${item.name}${item.scale ? ` (${item.scale})` : ""} × ${item.quantity} — $${item.lineTotal.toFixed(2)}`
    )
    .join("\n");

  const addr = order.shippingAddress;
  const addressLine = [addr?.fullName, addr?.line1, addr?.line2, addr?.city, addr?.postalCode, addr?.country]
    .filter(Boolean)
    .join(", ");

  const lines = [
    `Hi True Warrior Merch! I just placed an order (#${shortId}):`,
    "",
    "*Items:*",
    itemsText,
    "",
    `*Subtotal:* $${order.subtotal.toFixed(2)}`,
    `*Shipping:* ${order.shipping === 0 ? "FREE" : `$${order.shipping.toFixed(2)}`}`,
    ...(order.tax > 0 ? [`*Tax:* $${order.tax.toFixed(2)}`] : []),
    `*Total (${PAYMENT_METHOD_LABEL[order.paymentMethod]}):* $${order.total.toFixed(2)}`,
    "",
    `*Delivery Address:* ${addressLine}`,
    ...(addr?.phone ? [`*Phone:* ${addr.phone}`] : []),
  ];

  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function OrderConfirmationPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { refreshCart } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [storeWhatsAppNumber, setStoreWhatsAppNumber] = useState<string>(
    () => String(import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(/\D/g, "")
  );

  useEffect(() => {
    refreshCart();
    api
      .get<PaymentConfig>("/payments/config")
      .then((cfg) => {
        if (cfg.storeWhatsAppNumber) {
          setStoreWhatsAppNumber(cfg.storeWhatsAppNumber.replace(/\D/g, ""));
        }
      })
      .catch(() => {
        // Keep env fallback if config request fails
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    async function fetchOrder(attemptsLeft: number) {
      try {
        const data = await api.get<{ order: Order }>(`/orders/${orderId}`);
        if (cancelled) return;
        setOrder(data.order);

        // If Stripe just redirected back, webhook confirmation may arrive a second later
        if (data.order.paymentMethod === "stripe" && data.order.paymentStatus === "pending" && attemptsLeft > 0) {
          pollTimer = setTimeout(() => fetchOrder(attemptsLeft - 1), 2000);
        } else if (data.order.paymentStatus === "paid") {
          refreshCart();
        }
      } catch {
        if (!cancelled) setOrder(null);
      }
    }

    fetchOrder(5);

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const isCod = order?.paymentMethod === "cod";
  const isWaitingWebhook = order?.paymentMethod === "stripe" && order?.paymentStatus === "pending";

  const whatsAppUrl = useMemo(() => {
    if (!order || !storeWhatsAppNumber) return null;
    return buildWhatsAppOrderUrl(storeWhatsAppNumber, order);
  }, [order, storeWhatsAppNumber]);

  return (
    <div className="bg-[#0B0C10] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center py-16">
      {isWaitingWebhook ? (
        <Clock className="w-16 h-16 text-yellow-400 mb-6" />
      ) : (
        <CheckCircle className="w-16 h-16 text-[#FF6B35] mb-6" />
      )}

      <h1 className="text-4xl font-bold text-white mb-3">
        {isWaitingWebhook ? "Confirming Payment..." : "Order Confirmed!"}
      </h1>
      <p className="text-[#C5C6C7] mb-8 max-w-md">
        {isCod
          ? "Thank you for your order! Your items have been reserved, and confirmation details have been sent to your email and WhatsApp. Please have the cash amount ready when your package is delivered."
          : isWaitingWebhook
          ? "We're finalizing your payment confirmation with Stripe. You can check your order status below or in your order history."
          : "Thank you for your order. A confirmation has been sent to your email and WhatsApp, and you can track its status from your order history at any time."}
      </p>

      {order && (
        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 max-w-md w-full text-left mb-6 space-y-2.5">
          <div className="flex justify-between text-sm">
            <span className="text-[#C5C6C7]">Order ID</span>
            <span className="text-white font-mono">#{order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#C5C6C7]">Payment Method</span>
            <span className="text-white font-medium">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#C5C6C7]">Payment Status</span>
            <span className="text-[#FF6B35] font-bold capitalize">
              {isCod && order.paymentStatus === "pending" ? "Pay on Delivery" : order.paymentStatus}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#C5C6C7]">Fulfillment Status</span>
            <span className="text-white capitalize">{order.orderStatus}</span>
          </div>

          {order.items.length > 0 && (
            <div className="pt-3 mt-2 border-t border-white/10 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#C5C6C7]">Items</p>
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${item.scale || idx}`} className="flex justify-between gap-2 text-xs">
                  <span className="text-[#C5C6C7]">
                    {item.name}
                    {item.scale ? ` (${item.scale})` : ""} × {item.quantity}
                  </span>
                  <span className="text-white shrink-0">${item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 mt-2 border-t border-white/10 space-y-1 text-sm">
            <div className="flex justify-between text-xs text-[#C5C6C7]">
              <span>Subtotal</span>
              <span className="text-white">${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#C5C6C7]">
              <span>Shipping</span>
              <span className="text-white">{order.shipping === 0 ? "FREE" : `$${order.shipping.toFixed(2)}`}</span>
            </div>
            {order.tax > 0 && (
              <div className="flex justify-between text-xs text-[#C5C6C7]">
                <span>Tax</span>
                <span className="text-white">${order.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 font-bold">
              <span className="text-white">Total</span>
              <span className="text-[#FF6B35]">${order.total.toFixed(2)}</span>
            </div>
          </div>

          {isCod && (
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-[#C5C6C7]">
              <Banknote className="w-4 h-4 text-[#FF6B35] shrink-0" />
              <span>Amount due on delivery: ${order.total.toFixed(2)}</span>
            </div>
          )}
        </div>
      )}

      {whatsAppUrl && (
        <div className="max-w-md w-full mb-8">
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-[#0B0C10] font-bold py-3.5 px-6 rounded-lg transition-all shadow-lg"
          >
            <MessageCircle className="w-5 h-5" />
            Send Order Details on WhatsApp
          </a>
          <p className="text-xs text-[#C5C6C7] mt-2">
            Opens WhatsApp with your order summary pre-filled so you can chat directly with our team.
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-4">
        <Link to="/products" className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-8 py-3 rounded-lg font-bold transition-all">
          Continue Shopping
        </Link>
        <Link
          to="/orders"
          className="bg-[#1F2833] hover:bg-[#2A3540] border border-white/10 text-white px-8 py-3 rounded-lg font-bold transition-all"
        >
          View Orders
        </Link>
      </div>
    </div>
  );
}
