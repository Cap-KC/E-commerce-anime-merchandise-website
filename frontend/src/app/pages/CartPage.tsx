// ============================================================================
// src/app/pages/CartPage.tsx
// ============================================================================

import { Link, useNavigate } from "react-router";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";

export function CartPage() {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const FREE_SHIPPING_THRESHOLD = 75;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);

  async function handleQuantityChange(productId: string, nextQuantity: number) {
    if (nextQuantity < 1 || nextQuantity > 5) return;
    try {
      await updateQuantity(productId, nextQuantity);
    } catch {
      toast.error("Could not update quantity. Please try again.");
    }
  }

  async function handleRemove(productId: string) {
    try {
      await removeFromCart(productId);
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
    navigate("/checkout");
  }

  if (cart.items.length === 0) {
    return (
      <div className="bg-[#0B0C10] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <ShoppingBag className="w-16 h-16 text-[#C5C6C7] mb-6" />
        <h1 className="text-3xl font-bold text-white mb-3">Your cart is empty</h1>
        <p className="text-[#C5C6C7] mb-8">Find something worth adding to your collection.</p>
        <Link
          to="/"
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

        <div className="space-y-4 mb-8">
          {cart.items.map((item) => (
            <div
              key={item.productId}
              className="flex items-center gap-4 bg-[#1F2833] border border-white/10 rounded-xl p-4"
            >
              <img src={item.image} alt={item.name} className="w-20 h-24 object-cover rounded-lg" />
              <div className="flex-1">
                <h3 className="font-bold text-white">{item.name}</h3>
                {item.scale && <p className="text-sm text-[#C5C6C7]">Scale: {item.scale}</p>}
                <p className="text-[#FF6B35] font-bold mt-1">${item.price.toFixed(2)}</p>
              </div>

              <div className="flex items-center bg-[#0B0C10] border border-white/10 rounded-lg">
                <button
                  onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                  className="p-2 hover:bg-white/5 transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4 text-white" />
                </button>
                <span className="px-4 text-white font-bold">{item.quantity}</span>
                <button
                  onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                  className="p-2 hover:bg-white/5 transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4 text-white" />
                </button>
              </div>

              <p className="w-24 text-right font-bold text-white">${item.lineTotal.toFixed(2)}</p>

              <button
                onClick={() => handleRemove(item.productId)}
                className="p-2 text-[#C5C6C7] hover:text-red-400 transition-colors"
                aria-label="Remove item"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>

        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
          <div className="flex items-center justify-between text-[#C5C6C7] mb-2">
            <span>Subtotal ({cart.itemCount} items)</span>
            <span className="text-white font-bold">${cart.subtotal.toFixed(2)}</span>
          </div>
          <p className="text-xs text-[#C5C6C7] mb-4">Shipping and tax calculated at checkout.</p>
          <button
            onClick={handleCheckout}
            className="w-full bg-[#FF6B35] hover:bg-[#FF8555] text-white py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)]"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
