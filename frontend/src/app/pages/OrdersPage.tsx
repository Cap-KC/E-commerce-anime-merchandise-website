// ============================================================================
// src/app/pages/OrdersPage.tsx
// ============================================================================

import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { api } from "../../lib/api";
import type { Order } from "../../lib/types";

const STATUS_COLORS: Record<Order["orderStatus"], string> = {
  processing: "text-yellow-400",
  shipped: "text-blue-400",
  delivered: "text-green-400",
  cancelled: "text-red-400",
};

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ orders: Order[] }>("/orders")
      .then((data) => setOrders(data.orders))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-12">
      <div className="max-w-[900px] mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Your Orders</h1>

        {isLoading && <p className="text-[#C5C6C7]">Loading your orders...</p>}

        {!isLoading && orders.length === 0 && (
          <div className="flex flex-col items-center text-center py-20">
            <Package className="w-14 h-14 text-[#C5C6C7] mb-4" />
            <p className="text-[#C5C6C7]">You haven't placed any orders yet.</p>
          </div>
        )}

        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <p className="text-sm text-[#C5C6C7]">Order #{order.id.slice(0, 8)}</p>
                  <p className="text-xs text-[#C5C6C7]">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`font-bold capitalize ${STATUS_COLORS[order.orderStatus]}`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                {order.items.map((item) => (
                  <div key={item.productId} className="flex justify-between text-sm">
                    <span className="text-[#C5C6C7]">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="text-white">${item.lineTotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-white/10 pt-4 flex justify-between font-bold">
                <span className="text-white">Total</span>
                <span className="text-white">${order.total.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
