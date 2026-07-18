// ============================================================================
// src/app/pages/OrderConfirmationPage.tsx
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CheckCircle } from "lucide-react";
import { api } from "../../lib/api";
import type { Order } from "../../lib/types";

export function OrderConfirmationPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!orderId) return;
    api
      .get<{ order: Order }>(`/orders/${orderId}`)
      .then((data) => setOrder(data.order))
      .catch(() => setOrder(null));
  }, [orderId]);

  return (
    <div className="bg-[#0B0C10] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center py-16">
      <CheckCircle className="w-16 h-16 text-[#FF6B35] mb-6" />
      <h1 className="text-4xl font-bold text-white mb-3">Order Confirmed!</h1>
      <p className="text-[#C5C6C7] mb-8 max-w-md">
        Thank you for your order. A confirmation has been recorded, and you can track its status from your order
        history at any time.
      </p>

      {order && (
        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 max-w-md w-full text-left mb-8">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-[#C5C6C7]">Order ID</span>
            <span className="text-white font-mono">{order.id.slice(0, 8)}</span>
          </div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-[#C5C6C7]">Total</span>
            <span className="text-white font-bold">${order.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#C5C6C7]">Status</span>
            <span className="text-[#FF6B35] font-bold capitalize">{order.paymentStatus}</span>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        <Link to="/" className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-8 py-3 rounded-lg font-bold transition-all">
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
