// ============================================================================
// src/context/CartContext.tsx
//
// Shares the shopping cart (and cart actions like addToCart) with every
// component, and keeps the Navbar's cart icon badge in sync automatically.
// The cart lives on the BACKEND (tied to the logged-in user), so this
// context is really just a thin, always-up-to-date "cache" of it.
// ============================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { Cart } from "../lib/types";
import { useAuth } from "./AuthContext";

interface CartContextValue {
  cart: Cart;
  isLoading: boolean;
  addToCart: (productId: string, quantity?: number, scale?: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const EMPTY_CART: Cart = { items: [], subtotal: 0, itemCount: 0 };

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth(); // the cart only exists for logged-in users
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(false);

  async function refreshCart() {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setIsLoading(true);
    try {
      const data = await api.get<Cart>("/cart");
      setCart(data);
    } finally {
      setIsLoading(false);
    }
  }

  // Whenever the logged-in user changes (login/logout), reload their cart.
  useEffect(() => {
    refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function addToCart(productId: string, quantity = 1, scale?: string) {
    const data = await api.post<Cart>("/cart", { productId, quantity, scale });
    setCart(data);
  }

  async function updateQuantity(productId: string, quantity: number) {
    const data = await api.put<Cart>(`/cart/${productId}`, { quantity });
    setCart(data);
  }

  async function removeFromCart(productId: string) {
    const data = await api.delete<Cart>(`/cart/${productId}`);
    setCart(data);
  }

  async function clearCart() {
    const data = await api.delete<Cart>("/cart");
    setCart(data);
  }

  return (
    <CartContext.Provider
      value={{ cart, isLoading, addToCart, updateQuantity, removeFromCart, clearCart, refreshCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart() must be used inside a <CartProvider>.");
  }
  return context;
}
