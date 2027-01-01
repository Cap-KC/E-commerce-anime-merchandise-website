// ============================================================================
// src/lib/types.ts
// ============================================================================

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
  addresses: ShippingAddress[];
}

export interface ShippingAddress {
  id?: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface Product {
  id: string;
  name: string;
  series: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  tag?: string;
  scaleOptions: string[];
  stock: number;
  description: string;
  specs: Record<string, string>;
  images: string[];
  tags: string[];
}

export interface CartItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  stock?: number;
  scale: string | null;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

export type PaymentMethod = "stripe" | "paypal" | "cod";

export interface OrderCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
}

export interface Order {
  id: string;
  userId: string;
  customer?: OrderCustomer;
  items: CartItem[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  orderStatus: "processing" | "shipped" | "delivered" | "cancelled";
  paymentIntentId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface PaymentConfig {
  codOnlyMode?: boolean;
  stripeEnabled: boolean;
  paypalEnabled: boolean;
  codEnabled: boolean;
  codFee: number;
  codMaxAmount: number;
  freeShippingThreshold: number;
  flatShippingRate: number;
  taxRate: number;
  storeWhatsAppNumber?: string;
}

export interface AdminNotificationConfig {
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  whatsappProvider: string;
  defaultPhoneCountryCode: string;
  storeName: string;
}

export interface NotificationChannelResult {
  status: "sent" | "skipped" | "failed";
  to?: string;
  provider?: string;
  reason?: string;
  error?: string;
  manualUrl?: string | null;
}

export interface OrderNotificationResponse {
  order: Order;
  notifications: {
    email: NotificationChannelResult;
    whatsapp: NotificationChannelResult;
  };
}