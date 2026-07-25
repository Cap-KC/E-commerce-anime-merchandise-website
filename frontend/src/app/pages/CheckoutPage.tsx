// ============================================================================
// src/app/pages/CheckoutPage.tsx
//
// Local Simulated Checkout Flow:
//   1. "address" - Collect & validate shipping address, then create
//                  an Order on the local backend (status: pending payment).
//   2. "payment" - Show local dummy payment form to approve or decline 
//                  the order without using external payment providers.
// ============================================================================

import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { CreditCard, Building2, Lock, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { api, ApiError } from "../../lib/api";
import { validateShippingAddressForm } from "../../lib/validation";
import type { Order, ShippingAddress } from "../../lib/types";

type Step = "address" | "payment";
// Restored 'stripe' and 'paypal' as valid values to satisfy backend validation
type PaymentMethod = "stripe" | "paypal";

const EMPTY_ADDRESS: ShippingAddress = {
  fullName: "",
  line1: "",
  city: "",
  postalCode: "",
  country: "",
  phone: "",
};

export function CheckoutPage() {
  const { cart, clearCart } = useCart();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("address");
  const [address, setAddress] = useState<ShippingAddress>(EMPTY_ADDRESS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [order, setOrder] = useState<Order | null>(null);

  // Mock Card Form State
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);

  function updateAddressField(field: keyof ShippingAddress, value: string) {
    setAddress((prev) => ({ ...prev, [field]: value }));
  }

  /** Step 1 -> Step 2: Validate address & create pending order on backend */
  async function handleContinueToPayment() {
    const errors = validateShippingAddressForm(address);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const { order: createdOrder } = await api.post<{ order: Order }>("/orders", {
        shippingAddress: address,
        paymentMethod, // Sends 'stripe' or 'paypal'
      });
      
      setOrder(createdOrder);
      setStep("payment");
    } catch (err) {
      if (err instanceof ApiError && err.details) setFieldErrors(err.details);
      toast.error(err instanceof ApiError ? err.message : "Could not start checkout. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  /** Step 2: Submit mock charge to backend endpoint */
  async function handleProcessMockPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;

    setIsSubmitting(true);
    setPaymentError(null);

    try {
      const response = await api.post<{ success: boolean; transactionId: string; message?: string }>(
        "/payments/charge",
        {
          orderId: order.id,
          cardNumber,
          expiry,
          cvc,
          amount: cart.subtotal,
          method: paymentMethod,
        }
      );

      if (response.success) {
        await clearCart();
        toast.success("Payment successful! Your order is on its way.");
        navigate(`/order-confirmation?orderId=${order.id}&txn=${response.transactionId}`);
      } else {
        setPaymentError(response.message || "Payment was declined.");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setPaymentError(err.message);
      } else {
        setPaymentError("Local gateway simulation error. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (cart.items.length === 0 && step === "address") {
    return (
      <div className="bg-[#0B0C10] min-h-[60vh] flex items-center justify-center text-[#C5C6C7]">
        Your cart is empty - add something before checking out.
      </div>
    );
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-12">
      <div className="max-w-[900px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10">
        <div>
          <h1 className="text-4xl font-bold text-white mb-8">Checkout</h1>

          {step === "address" && (
            <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-6">Shipping Address</h2>
              <div className="space-y-4">
                <AddressField label="Full Name" field="fullName" address={address} errors={fieldErrors} onChange={updateAddressField} />
                <AddressField label="Street Address" field="line1" address={address} errors={fieldErrors} onChange={updateAddressField} />
                <div className="grid grid-cols-2 gap-4">
                  <AddressField label="City" field="city" address={address} errors={fieldErrors} onChange={updateAddressField} />
                  <AddressField label="Postal / ZIP Code" field="postalCode" address={address} errors={fieldErrors} onChange={updateAddressField} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <AddressField label="Country" field="country" address={address} errors={fieldErrors} onChange={updateAddressField} />
                  <AddressField label="Phone" field="phone" address={address} errors={fieldErrors} onChange={updateAddressField} />
                </div>
              </div>

              <h2 className="text-xl font-bold text-white mt-8 mb-4">Payment Method (Local Sandbox)</h2>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <PaymentMethodOption
                  label="Card / Express Checkout"
                  icon={<CreditCard className="w-5 h-5" />}
                  selected={paymentMethod === "stripe"}
                  onSelect={() => setPaymentMethod("stripe")}
                />
                <PaymentMethodOption
                  label="PayPal Gateway"
                  icon={<Building2 className="w-5 h-5" />}
                  selected={paymentMethod === "paypal"}
                  onSelect={() => setPaymentMethod("paypal")}
                />
              </div>

              <button
                onClick={handleContinueToPayment}
                disabled={isSubmitting}
                className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Preparing checkout...
                  </>
                ) : (
                  "Continue to Payment"
                )}
              </button>
            </div>
          )}

          {step === "payment" && order && (
            <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="text-[#FF6B35] w-6 h-6" /> Local Sandbox Gateway
                </h2>
                <span className="text-xs bg-[#FF6B35]/20 text-[#FF6B35] border border-[#FF6B35]/40 px-2.5 py-1 rounded-full font-mono">
                  Order #{order.id}
                </span>
              </div>

              {paymentError && (
                <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg flex items-center gap-3 text-red-300 text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                  {paymentError}
                </div>
              )}

              <form onSubmit={handleProcessMockPayment} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#C5C6C7] mb-2">Card Number</label>
                  <input
                    type="text"
                    placeholder="4532 0000 0000 1234"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                    className="w-full bg-[#0B0C10] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                  />
                  <p className="text-xs text-[#C5C6C7] mt-1.5">
                    Pro tip: Enter a card ending in <code className="text-[#FF6B35] font-bold">0000</code> to test card decline.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#C5C6C7] mb-2">Expiration</label>
                    <input
                      type="text"
                      placeholder="MM/YY"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      required
                      className="w-full bg-[#0B0C10] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#C5C6C7] mb-2">CVC / CVV</label>
                    <input
                      type="text"
                      placeholder="123"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value)}
                      required
                      className="w-full bg-[#0B0C10] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-6 bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Processing Charge...
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" /> Pay ${cart.subtotal.toFixed(2)}
                    </>
                  )}
                </button>
              </form>

              <button
                onClick={() => setStep("address")}
                disabled={isSubmitting}
                className="text-[#C5C6C7] hover:text-white text-sm mt-6 transition-colors block"
              >
                ← Back to shipping address
              </button>
            </div>
          )}
        </div>

        {/* Order summary sidebar */}
        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 h-fit sticky top-24">
          <h2 className="text-lg font-bold text-white mb-4">Order Summary</h2>
          <div className="space-y-3 mb-4">
            {cart.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-[#C5C6C7]">
                  {item.name} × {item.quantity}
                </span>
                <span className="text-white">${item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-4 flex justify-between font-bold">
            <span className="text-white">Subtotal</span>
            <span className="text-white">${cart.subtotal.toFixed(2)}</span>
          </div>
          <p className="text-xs text-[#C5C6C7] mt-2">Final shipping & tax shown after you place the order.</p>
        </div>
      </div>
    </div>
  );
}

function AddressField({
  label,
  field,
  address,
  errors,
  onChange,
}: {
  label: string;
  field: keyof ShippingAddress;
  address: ShippingAddress;
  errors: Record<string, string>;
  onChange: (field: keyof ShippingAddress, value: string) => void;
}) {
  return (
    <div>
      <label className="block text-white mb-2 text-sm">{label}</label>
      <input
        type="text"
        value={address[field]}
        onChange={(e) => onChange(field, e.target.value)}
        className={`w-full bg-[#0B0C10] border rounded-lg py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35] transition-all ${
          errors[field] ? "border-red-500" : "border-white/10"
        }`}
      />
      {errors[field] && <p className="text-red-400 text-xs mt-1">{errors[field]}</p>}
    </div>
  );
}

function PaymentMethodOption({
  label,
  icon,
  selected,
  onSelect,
}: {
  label: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex items-center gap-3 border-2 rounded-lg p-4 text-left transition-all ${
        selected ? "border-[#FF6B35] bg-[#FF6B35]/10" : "border-white/10 hover:border-white/30"
      }`}
    >
      <span className="text-[#FF6B35]">{icon}</span>
      <span className="text-sm text-white font-medium">{label}</span>
    </button>
  );
}