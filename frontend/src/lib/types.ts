// ============================================================================
// src/lib/types.ts
//
// TypeScript types describing the shape of the data our backend sends.
// Keeping these in one file means every component agrees on what a
// "Product" or "User" looks like.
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
  city: string;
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
  scale: string | null;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

export interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentMethod: "stripe" | "paypal";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  orderStatus: "processing" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
}
