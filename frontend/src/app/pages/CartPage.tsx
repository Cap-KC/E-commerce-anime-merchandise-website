// ============================================================================
// src/app/pages/CartPage.tsx
// ============================================================================

import { Link, useNavigate } from "react-router";
import { Minus, Plus, Trash2, ShoppingBag, AlertTriangle } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../lib/api";
import { toast } from "sonner";

export function CartPage() {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const FREE_SHIPPING_THRESHOLD = 75;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);
  const hasStockIssue = cart.items.some(
    (item) => item.stock !== undefined && (item.stock <= 0 || item.quantity > item.stock)
  );

  async function handleQuantityChange(productId: string, scale: string | null, nextQuantity: number, maxStock?: number) {
    const cap = maxStock !== undefined ? Math.min(5, maxStock) : 5;
    if (nextQuantity < 1 || nextQuantity > cap) return;
    try {
      await updateQuantity(productId, nextQuantity, scale);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update quantity. Please try again.");
    }
  }

  async function handleRemove(productId: string, scale: string | null) {
    try {
      await removeFromCart(productId, scale);
      toast.success("Item removed from cart.");
    } catch {
      toast.error("Could not remove item. Please try again.");
    }
  }

  function handleCheckout() {
    if (!user) {
      toast.info("Please log in to check out.");
      navigate("/login");
      return;
    }
    if (hasStockIssue) {
      toast.error("Please remove or adjust out-of-stock items before checking out.");
      return;
    }
    navigate("/checkout");
  }

  if (cart.items.length === 0) {
    return (
      <div className="bg-[#0B0C10] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <ShoppingBag className="w-16 h-16 text-[#C5C6C7] mb-6" />
        <h1 className="text-3xl font-bold text-white mb-3">Your cart is empty</h1>
        <p className="text-[#C5C6C7] mb-8">Find something worth adding to your collection.</p>
        <Link
          to="/products"
          className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-8 py-3 rounded-lg font-bold transition-all"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-12">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Your Cart</h1>

        {remainingForFreeShipping > 0 && (
          <div className="bg-[#FF6B35]/10 border border-[#FF6B35]/40 text-[#FF6B35] rounded-lg px-4 py-3 mb-6 text-sm">
            Add ${remainingForFreeShipping.toFixed(2)} more to unlock free shipping!
          </div>
        )}

        {hasStockIssue && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 rounded-lg px-4 py-3 mb-6 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Some items in your cart exceed current stock. Please adjust quantities or remove them before checkout.
          </div>
        )}

        <div className="space-y-4 mb-8">
          {cart.items.map((item) => {
            const outOfStock = item.stock !== undefined && item.stock <= 0;
            const exceedsStock = item.stock !== undefined && item.stock > 0 && item.quantity > item.stock;
            const maxAllowed = item.stock !== undefined ? Math.min(5, Math.max(1, item.stock)) : 5;

            return (
              <div
                key={`${item.productId}-${item.scale || "default"}`}
                className="flex flex-wrap sm:flex-nowrap items-center gap-4 bg-[#1F2833] border border-white/10 rounded-xl p-4"
              >
                <img src={item.image} alt={item.name} className="w-20 h-24 object-cover rounded-lg shrink-0" />
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.productId}`} className="font-bold text-white hover:text-[#FF6B35] transition-colors">
                    {item.name}
                  </Link>
                  {item.scale && <p className="text-sm text-[#C5C6C7]">Scale / Size: {item.scale}</p>}
                  <p className="text-[#FF6B35] font-bold mt-1">${item.price.toFixed(2)}</p>
                  {outOfStock && <p className="text-xs text-red-400 mt-1">Out of stock</p>}
                  {exceedsStock && (
                    <p className="text-xs text-yellow-400 mt-1">Only {item.stock} left in stock</p>
                  )}
                </div>

                <div className="flex items-center bg-[#0B0C10] border border-white/10 rounded-lg">
                  <button
                    onClick={() => handleQuantityChange(item.productId, item.scale, item.quantity - 1, item.stock)}
                    disabled={item.quantity <= 1}
                    className="p-2 hover:bg-white/5 disabled:opacity-40 transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4 text-white" />
                  </button>
                  <span className="px-4 text-white font-bold">{item.quantity}</span>
                  <button
                    onClick={() => handleQuantityChange(item.productId, item.scale, item.quantity + 1, item.stock)}
                    disabled={outOfStock || item.quantity >= maxAllowed}
                    className="p-2 hover:bg-white/5 disabled:opacity-40 transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4 text-white" />
                  </button>
                </div>

                <p className="w-24 text-right font-bold text-white">${item.lineTotal.toFixed(2)}</p>

                <button
                  onClick={() => handleRemove(item.productId, item.scale)}
                  className="p-2 text-[#C5C6C7] hover:text-red-400 transition-colors"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
          <div className="flex items-center justify-between text-[#C5C6C7] mb-2">
            <span>Subtotal ({cart.itemCount} items)</span>
            <span className="text-white font-bold">${cart.subtotal.toFixed(2)}</span>
          </div>
          <p className="text-xs text-[#C5C6C7] mb-4">Shipping, tax, and payment options (including Cash on Delivery) calculated at checkout.</p>
          <button
            onClick={handleCheckout}
            disabled={hasStockIssue}
            className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)]"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
