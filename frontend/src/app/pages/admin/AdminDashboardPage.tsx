// ============================================================================
// src/app/pages/admin/AdminDashboardPage.tsx
//
// Full admin console with two tabs:
//   1. Products: catalog stats, search/filters, Add/Edit/Delete products
//   2. Orders: view all customer orders (COD, Stripe, PayPal), update
//      fulfillment status (auto-restocks on cancel), and mark COD payments
//      as collected/paid upon delivery.
// ============================================================================

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  Banknote,
  Boxes,
  Check,
  ClipboardList,
  Layers,
  Loader2,
  Mail,
  MessageCircle,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "../../../lib/api";
import type {
  AdminNotificationConfig,
  Order,
  OrderNotificationResponse,
  Product,
} from "../../../lib/types";
import { ImageWithFallback } from "../../components/figma/ImageWithFallback";

const LOW_STOCK_THRESHOLD = 10;

const ORDER_STATUSES: Order["orderStatus"][] = ["processing", "shipped", "delivered", "cancelled"];
const PAYMENT_STATUSES: Order["paymentStatus"][] = ["pending", "paid", "failed", "refunded"];

interface PendingOrderChange {
  previousPaymentStatus: Order["paymentStatus"];
  previousOrderStatus: Order["orderStatus"];
}

function normalizePhoneDigitsForWhatsApp(rawPhone?: string | null, defaultCountryCode = ""): string | null {
  if (!rawPhone) return null;
  let cleaned = String(rawPhone).trim().replace(/^whatsapp:/i, "");
  cleaned = cleaned.replace(/[\s\-().]/g, "");

  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  const defaultCC = defaultCountryCode.replace(/[^\d+]/g, "");
  const normalizedCC = defaultCC ? (defaultCC.startsWith("+") ? defaultCC : `+${defaultCC}`) : "";

  if (!cleaned.startsWith("+")) {
    if (cleaned.startsWith("0") && normalizedCC) {
      cleaned = `${normalizedCC}${cleaned.replace(/^0+/, "")}`;
    } else if (normalizedCC && cleaned.length <= 10) {
      cleaned = `${normalizedCC}${cleaned}`;
    } else {
      cleaned = `+${cleaned}`;
    }
  }

  const digits = cleaned.slice(1).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

function buildStatusTransition(prev: string | undefined, curr: string): string {
  const currUpper = curr.toUpperCase();
  const prevUpper = prev ? prev.toUpperCase() : "";
  return prevUpper && prevUpper !== currUpper ? `${prevUpper} → ${currUpper}` : currUpper;
}

function buildCustomerWhatsAppStatusUrl(
  order: Order,
  change: PendingOrderChange | undefined,
  config: AdminNotificationConfig | null
): string | null {
  const rawPhone = order.shippingAddress?.phone || order.customer?.phone;
  const digits = normalizePhoneDigitsForWhatsApp(rawPhone, config?.defaultPhoneCountryCode || "");
  if (!digits) return null;

  const storeName = config?.storeName || "True Warrior Merch";
  const shortId = order.id.slice(0, 8).toUpperCase();
  const recipientName =
    order.shippingAddress?.fullName ||
    order.customer?.firstName ||
    "Valued Customer";

  let headline = `🔔 *Order Update — ${storeName}*`;
  let summaryLine = `Hi ${recipientName}, here is an update on your order #${shortId}.`;

  if (order.orderStatus === "delivered" && order.paymentStatus === "paid") {
    headline = `📦✅ *Order Delivered & Paid — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, great news! Your order #${shortId} has been delivered and your payment of $${order.total.toFixed(2)} is confirmed as paid. Thank you for shopping with us!`;
  } else if (order.orderStatus === "delivered") {
    headline = `📦 *Order Delivered — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been delivered! We hope you enjoy your items.`;
  } else if (order.orderStatus === "shipped") {
    headline = `🚚 *Order Shipped — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been shipped and is on its way!`;
  } else if (order.orderStatus === "cancelled") {
    headline = `❌ *Order Cancelled — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been cancelled. Reply here if you have any questions.`;
  } else if (order.paymentStatus === "paid") {
    headline = `💳 *Payment Confirmed — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, we have confirmed your payment of $${order.total.toFixed(2)} for order #${shortId}.`;
  } else if (order.paymentStatus === "refunded") {
    headline = `💸 *Payment Refunded — ${storeName}*`;
    summaryLine = `Hi ${recipientName}, your payment for order #${shortId} has been refunded.`;
  }

  const itemsText = order.items
    .map(
      (item) =>
        `• ${item.name}${item.scale ? ` (${item.scale})` : ""} × ${item.quantity} — $${(
          item.lineTotal ?? item.price * item.quantity
        ).toFixed(2)}`
    )
    .join("\n");

  const lines = [
    headline,
    "",
    summaryLine,
    "",
    `*Order ID:* #${shortId}`,
    `*Payment Status:* ${buildStatusTransition(change?.previousPaymentStatus, order.paymentStatus)}`,
    `*Fulfillment Status:* ${buildStatusTransition(change?.previousOrderStatus, order.orderStatus)}`,
    "",
    "*Items:*",
    itemsText,
    "",
    `*Total:* $${order.total.toFixed(2)}`,
    `View your order: ${window.location.origin}/orders`,
  ];

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<"products" | "orders">("products");

  // --- Products state ---
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // --- Orders state ---
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>("all");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [notifyingOrderId, setNotifyingOrderId] = useState<string | null>(null);
  const [notificationConfig, setNotificationConfig] = useState<AdminNotificationConfig | null>(null);
  const [pendingNotify, setPendingNotify] = useState<Record<string, PendingOrderChange>>({});
  const [notifiedOrderIds, setNotifiedOrderIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  function loadProducts() {
    setIsLoadingProducts(true);
    api
      .get<{ products: Product[] }>("/products")
      .then((data) => setProducts(data.products))
      .catch(() => toast.error("Could not load products."))
      .finally(() => setIsLoadingProducts(false));
  }

  function loadOrders() {
    setIsLoadingOrders(true);
    api
      .get<{ orders: Order[]; notificationConfig?: AdminNotificationConfig }>("/orders/admin/all")
      .then((data) => {
        setOrders(data.orders);
        if (data.notificationConfig) {
          setNotificationConfig(data.notificationConfig);
        }
      })
      .catch(() => toast.error("Could not load orders."))
      .finally(() => setIsLoadingOrders(false));
  }

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products]
  );

  const stats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD).length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const pendingCodOrders = orders.filter((o) => o.paymentMethod === "cod" && o.paymentStatus === "pending" && o.orderStatus !== "cancelled").length;
    return { totalProducts: products.length, totalStock, lowStock, outOfStock, totalOrders: orders.length, pendingCodOrders };
  }, [products, orders]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search.trim() ||
        p.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        p.series.toLowerCase().includes(search.trim().toLowerCase());
      const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low" && p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD) ||
        (stockFilter === "out" && p.stock === 0);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === "all" || o.orderStatus === orderStatusFilter;
      const matchesMethod = paymentMethodFilter === "all" || o.paymentMethod === paymentMethodFilter;
      return matchesStatus && matchesMethod;
    });
  }, [orders, orderStatusFilter, paymentMethodFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete product. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleUpdateOrder(orderId: string, updates: { orderStatus?: Order["orderStatus"]; paymentStatus?: Order["paymentStatus"] }) {
    const existingOrder = orders.find((o) => o.id === orderId);
    setUpdatingOrderId(orderId);
    try {
      const data = await api.put<{ order: Order }>(`/orders/${orderId}/status`, updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      if (updates.orderStatus === "cancelled") {
        loadProducts(); // Refresh catalog stock counts after restock
      }

      if (existingOrder) {
        setPendingNotify((prev) => {
          const base = prev[orderId] || {
            previousPaymentStatus: existingOrder.paymentStatus,
            previousOrderStatus: existingOrder.orderStatus,
          };
          const isBackToOriginal =
            data.order.paymentStatus === base.previousPaymentStatus &&
            data.order.orderStatus === base.previousOrderStatus;
          if (isBackToOriginal) {
            const next = { ...prev };
            delete next[orderId];
            return next;
          }
          return { ...prev, [orderId]: base };
        });
        setNotifiedOrderIds((prev) => {
          if (!prev[orderId]) return prev;
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
      }

      toast.success("Order updated. Click 'Send Email' to notify the customer.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update order.");
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleNotifyCustomer(order: Order) {
    setNotifyingOrderId(order.id);
    const changeInfo = pendingNotify[order.id];
    try {
      const data = await api.post<OrderNotificationResponse>(`/orders/${order.id}/notify`, {
        ...(changeInfo
          ? {
              previousPaymentStatus: changeInfo.previousPaymentStatus,
              previousOrderStatus: changeInfo.previousOrderStatus,
            }
          : {}),
      });

      const { email, whatsapp } = data.notifications;
      const emailSent = email.status === "sent";
      const whatsappSent = whatsapp.status === "sent";

      if (emailSent && whatsappSent) {
        toast.success(`Email (${email.to}) and WhatsApp update sent to customer.`);
      } else if (emailSent && whatsapp.status === "skipped") {
        toast.success(
          `Update email sent to ${email.to}. WhatsApp API isn't configured yet — use the WhatsApp button if needed.`
        );
      } else if (emailSent && whatsapp.status === "failed") {
        toast.warning(`Email sent to ${email.to}, but WhatsApp failed: ${whatsapp.error || "Unknown error"}`);
      } else if (whatsappSent) {
        toast.warning(
          `WhatsApp sent to ${whatsapp.to}, but email was not sent (${email.error || email.reason || "Check SMTP config"}).`
        );
      } else {
        toast.error(
          `Could not send email: ${email.error || email.reason || "Check SMTP settings in backend .env"}.`
        );
      }

      if (emailSent || whatsappSent) {
        setPendingNotify((prev) => {
          const next = { ...prev };
          delete next[order.id];
          return next;
        });
        setNotifiedOrderIds((prev) => ({ ...prev, [order.id]: true }));
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not send notification email.");
    } finally {
      setNotifyingOrderId(null);
    }
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-10">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-[#C5C6C7] mt-1">Manage your product catalog and fulfill customer orders.</p>
          </div>
          <Link
            to="/admin/products/new"
            className="flex items-center gap-2 bg-[#FF6B35] hover:bg-[#e85a28] text-white font-semibold px-5 py-3 rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" /> Add Product
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <StatCard icon={<Layers className="w-5 h-5" />} label="Products" value={stats.totalProducts} />
          <StatCard icon={<Boxes className="w-5 h-5" />} label="Units In Stock" value={stats.totalStock} />
          <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="Low Stock" value={stats.lowStock} accent="text-yellow-400" />
          <StatCard icon={<PackageX className="w-5 h-5" />} label="Out Of Stock" value={stats.outOfStock} accent="text-red-400" />
          <StatCard icon={<ClipboardList className="w-5 h-5" />} label="Total Orders" value={stats.totalOrders} accent="text-blue-400" />
          <StatCard icon={<Banknote className="w-5 h-5" />} label="Pending COD" value={stats.pendingCodOrders} accent="text-emerald-400" />
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 border-b border-white/10 mb-6">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-5 py-3 font-semibold text-sm border-b-2 transition-colors ${
              activeTab === "products"
                ? "border-[#FF6B35] text-white"
                : "border-transparent text-[#C5C6C7] hover:text-white"
            }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`px-5 py-3 font-semibold text-sm border-b-2 transition-colors ${
              activeTab === "orders"
                ? "border-[#FF6B35] text-white"
                : "border-transparent text-[#C5C6C7] hover:text-white"
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>

        {activeTab === "products" && (
          <>
            {/* Product filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#C5C6C7]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or series..."
                  className="w-full bg-[#1F2833] border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as "all" | "low" | "out")}
                className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              >
                <option value="all">All Stock Levels</option>
                <option value="low">Low Stock</option>
                <option value="out">Out Of Stock</option>
              </select>
            </div>

            {/* Products Table */}
            <div className="bg-[#1F2833] border border-white/10 rounded-xl overflow-hidden">
              {isLoadingProducts ? (
                <p className="text-[#C5C6C7] text-center py-16">Loading products...</p>
              ) : filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center text-center py-16">
                  <Package className="w-12 h-12 text-[#C5C6C7] mb-3" />
                  <p className="text-[#C5C6C7]">
                    {products.length === 0 ? "No products yet. Add your first one!" : "No products match your filters."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-sm text-[#C5C6C7]">
                        <th className="px-5 py-3 font-medium">Product</th>
                        <th className="px-5 py-3 font-medium">Category</th>
                        <th className="px-5 py-3 font-medium">Price</th>
                        <th className="px-5 py-3 font-medium">Stock</th>
                        <th className="px-5 py-3 font-medium">Rating</th>
                        <th className="px-5 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => (
                        <tr key={product.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <ImageWithFallback
                                src={product.images[0]}
                                alt={product.name}
                                className="w-12 h-14 object-cover rounded-md shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-white text-sm truncate max-w-[260px]">{product.name}</p>
                                <p className="text-[#C5C6C7] text-xs">{product.series}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-[#C5C6C7] text-sm whitespace-nowrap">{product.category}</td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span className="text-white font-medium">${product.price.toFixed(2)}</span>
                            {product.originalPrice && (
                              <span className="text-[#C5C6C7] text-xs line-through ml-2">
                                ${product.originalPrice.toFixed(2)}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span
                              className={`text-sm font-medium ${
                                product.stock === 0
                                  ? "text-red-400"
                                  : product.stock < LOW_STOCK_THRESHOLD
                                  ? "text-yellow-400"
                                  : "text-green-400"
                              }`}
                            >
                              {product.stock === 0 ? "Out of stock" : `${product.stock} units`}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-[#C5C6C7] text-sm whitespace-nowrap">
                            {product.rating.toFixed(1)} ★ ({product.reviewCount})
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                to={`/admin/products/${product.id}/edit`}
                                className="p-2 rounded-lg hover:bg-white/10 text-[#C5C6C7] hover:text-white transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => setDeleteTarget(product)}
                                className="p-2 rounded-lg hover:bg-red-500/10 text-[#C5C6C7] hover:text-red-400 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "orders" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex flex-wrap gap-3">
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                >
                  <option value="all">All Order Statuses</option>
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st} className="capitalize">
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                >
                  <option value="all">All Payment Methods</option>
                  <option value="cod">Cash on Delivery</option>
                  <option value="stripe">Stripe</option>
                  <option value="paypal">PayPal</option>
                </select>
              </div>

              {notificationConfig && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                      notificationConfig.emailEnabled
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-yellow-500/10 border-yellow-500/30 text-yellow-300"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {notificationConfig.emailEnabled ? "Email: Ready" : "Email: Not configured"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                      notificationConfig.whatsappEnabled
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-white/5 border-white/15 text-[#C5C6C7]"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                    {notificationConfig.whatsappEnabled
                      ? `WhatsApp API: Active (${notificationConfig.whatsappProvider})`
                      : "WhatsApp API: Not set up (manual button ready)"}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-[#1F2833] border border-white/10 rounded-xl overflow-hidden">
              {isLoadingOrders ? (
                <p className="text-[#C5C6C7] text-center py-16">Loading orders...</p>
              ) : filteredOrders.length === 0 ? (
                <div className="flex flex-col items-center text-center py-16">
                  <ClipboardList className="w-12 h-12 text-[#C5C6C7] mb-3" />
                  <p className="text-[#C5C6C7]">No orders match your filters.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-sm text-[#C5C6C7]">
                        <th className="px-5 py-3 font-medium">Order</th>
                        <th className="px-5 py-3 font-medium">Customer &amp; Address</th>
                        <th className="px-5 py-3 font-medium">Items</th>
                        <th className="px-5 py-3 font-medium">Total</th>
                        <th className="px-5 py-3 font-medium">Method</th>
                        <th className="px-5 py-3 font-medium">Payment</th>
                        <th className="px-5 py-3 font-medium">Fulfillment</th>
                        <th className="px-5 py-3 font-medium">Notify Customer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => {
                        const changeInfo = pendingNotify[order.id];
                        const hasPendingChange = Boolean(changeInfo);
                        const wasNotified = Boolean(notifiedOrderIds[order.id]);
                        const isNotifying = notifyingOrderId === order.id;
                        const isBusy = updatingOrderId === order.id || isNotifying;
                        const customerEmail = order.customer?.email;
                        const customerPhone = order.shippingAddress?.phone || order.customer?.phone;
                        const canSendAutoNotify = Boolean(
                          customerEmail || (notificationConfig?.whatsappEnabled && customerPhone)
                        );
                        const notifyLabel = notificationConfig?.whatsappEnabled
                          ? "Send Update"
                          : "Send Email";
                        const whatsAppUrl = buildCustomerWhatsAppStatusUrl(
                          order,
                          changeInfo,
                          notificationConfig
                        );

                        return (
                          <tr key={order.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03] align-top">
                            <td className="px-5 py-4 whitespace-nowrap">
                              <p className="text-white font-mono text-sm">#{order.id.slice(0, 8)}</p>
                              <p className="text-[#C5C6C7] text-xs">{new Date(order.createdAt).toLocaleDateString()}</p>
                            </td>
                            <td className="px-5 py-4 text-sm min-w-[200px]">
                              <p className="text-white font-medium">
                                {order.shippingAddress?.fullName ||
                                  (order.customer ? `${order.customer.firstName} ${order.customer.lastName}` : "Customer")}
                              </p>
                              {order.customer?.email && (
                                <p className="text-[#C5C6C7] text-xs">{order.customer.email}</p>
                              )}
                              {order.shippingAddress && (
                                <p className="text-[#C5C6C7] text-xs mt-1">
                                  {order.shippingAddress.line1}, {order.shippingAddress.city} {order.shippingAddress.postalCode},{" "}
                                  {order.shippingAddress.country} • {order.shippingAddress.phone}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-4 text-xs text-[#C5C6C7] min-w-[180px]">
                              {order.items.map((item, idx) => (
                                <div key={`${item.productId || item.name}-${idx}`}>
                                  {item.name}
                                  {item.scale ? ` (${item.scale})` : ""} × {item.quantity}
                                </div>
                              ))}
                            </td>
                            <td className="px-5 py-4 text-white font-semibold whitespace-nowrap">
                              ${order.total.toFixed(2)}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-white/10 text-white">
                                {order.paymentMethod}
                              </span>
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <select
                                aria-label={`Payment status for order #${order.id.slice(0, 8)}`}
                                value={order.paymentStatus}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleUpdateOrder(order.id, {
                                    paymentStatus: e.target.value as Order["paymentStatus"],
                                  })
                                }
                                className="bg-[#0B0C10] border border-white/15 rounded-md px-2.5 py-1.5 text-xs text-white capitalize focus:outline-none focus:border-[#FF6B35]"
                              >
                                {PAYMENT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <select
                                aria-label={`Fulfillment status for order #${order.id.slice(0, 8)}`}
                                value={order.orderStatus}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleUpdateOrder(order.id, {
                                    orderStatus: e.target.value as Order["orderStatus"],
                                  })
                                }
                                className="bg-[#0B0C10] border border-white/15 rounded-md px-2.5 py-1.5 text-xs text-white capitalize focus:outline-none focus:border-[#FF6B35]"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleNotifyCustomer(order)}
                                  disabled={isBusy || !canSendAutoNotify}
                                  title={
                                    !canSendAutoNotify
                                      ? "Customer email is not available"
                                      : notificationConfig?.whatsappEnabled
                                      ? "Send status update via Email & WhatsApp API"
                                      : "Send status update email to customer"
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                    hasPendingChange
                                      ? "bg-[#FF6B35] hover:bg-[#e85a28] text-white shadow-sm shadow-[#FF6B35]/30"
                                      : wasNotified
                                      ? "bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300"
                                      : "bg-white/5 hover:bg-white/10 border border-white/15 text-[#C5C6C7] hover:text-white"
                                  }`}
                                >
                                  {isNotifying ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Sending...
                                    </>
                                  ) : hasPendingChange ? (
                                    <>
                                      <Mail className="w-3.5 h-3.5" />
                                      {notifyLabel}
                                    </>
                                  ) : wasNotified ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Sent
                                    </>
                                  ) : (
                                    <>
                                      <Mail className="w-3.5 h-3.5" />
                                      {notifyLabel}
                                    </>
                                  )}
                                </button>

                                {whatsAppUrl ? (
                                  <a
                                    href={whatsAppUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open WhatsApp with a pre-filled status update for this customer"
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                      hasPendingChange
                                        ? "bg-[#25D366] hover:bg-[#1EBE5D] text-[#0B0C10]"
                                        : "bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-[#25D366]"
                                    }`}
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    WhatsApp
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    disabled
                                    title="Customer phone number is not available"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-white/5 border border-white/10 text-[#C5C6C7]/50 cursor-not-allowed"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    WhatsApp
                                  </button>
                                )}
                              </div>
                              {hasPendingChange && (
                                <p className="text-[11px] text-[#FF6B35] mt-1">
                                  Status updated — notify customer
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold text-white mb-2">Delete product?</h2>
            <p className="text-[#C5C6C7] text-sm mb-6">
              This will permanently remove <span className="text-white">"{deleteTarget.name}"</span> from your
              catalog. This can't be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg text-[#C5C6C7] hover:text-white hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent = "text-[#FF6B35]",
}: {
  icon: ReactNode;
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="bg-[#1F2833] border border-white/10 rounded-xl p-5">
      <div className={`flex items-center gap-2 mb-2 ${accent}`}>{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-[#C5C6C7] text-sm">{label}</p>
    </div>
  );
}
