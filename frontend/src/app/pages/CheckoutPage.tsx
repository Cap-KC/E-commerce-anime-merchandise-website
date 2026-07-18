// ============================================================================
// src/app/pages/CheckoutPage.tsx
//
// The checkout flow has two steps:
//   1. "address"  - collect + validate the shipping address, then create
//                   an Order on the backend (status: pending payment).
//   2. "payment"  - show either the Stripe payment form (cards / Apple Pay
//                   / Klarna / Affirm) or the PayPal button, depending on
//                   what the customer picked.
// ============================================================================

import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { CreditCard } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { api, ApiError } from "../../lib/api";
import { validateShippingAddressForm } from "../../lib/validation";
import type { Order, ShippingAddress } from "../../lib/types";
import { StripePaymentForm } from "../components/StripePaymentForm";
import { PaypalButton } from "../components/PaypalButton";

type Step = "address" | "payment";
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
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(null);

  function updateAddressField(field: keyof ShippingAddress, value: string) {
    setAddress((prev) => ({ ...prev, [field]: value }));
  }

  /** Step 1 -> Step 2: validate the address, create the order, then (for
   * Stripe) immediately create the PaymentIntent so the payment form is
   * ready to render. */
  async function handleContinueToPayment() {
    const errors = validateShippingAddressForm(address);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const { order: createdOrder } = await api.post<{ order: Order }>("/orders", {
        shippingAddress: address,
        paymentMethod,
      });
      setOrder(createdOrder);

      if (paymentMethod === "stripe") {
        const data = await api.post<{ clientSecret: string }>("/payments/stripe/create-payment-intent", {
          orderId: createdOrder.id,
        });
        setStripeClientSecret(data.clientSecret);
      }

      setStep("payment");
    } catch (err) {
      if (err instanceof ApiError && err.details) setFieldErrors(err.details);
      toast.error(err instanceof ApiError ? err.message : "Could not start checkout. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePaymentSuccess() {
    await clearCart();
    toast.success("Payment successful! Your order is on its way.");
    navigate(`/order-confirmation${order ? `?orderId=${order.id}` : ""}`);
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

              <h2 className="text-xl font-bold text-white mt-8 mb-4">Payment Method</h2>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <PaymentMethodOption
                  label="Card / Apple Pay / Klarna / Affirm"
                  icon={<CreditCard className="w-5 h-5" />}
                  selected={paymentMethod === "stripe"}
                  onSelect={() => setPaymentMethod("stripe")}
                />
                <PaymentMethodOption
                  label="PayPal"
                  icon={<span className="font-bold text-sm">PP</span>}
                  selected={paymentMethod === "paypal"}
                  onSelect={() => setPaymentMethod("paypal")}
                />
              </div>

              <button
                onClick={handleContinueToPayment}
                disabled={isSubmitting}
                className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all"
              >
                {isSubmitting ? "Preparing checkout..." : "Continue to Payment"}
              </button>
            </div>
          )}

          {step === "payment" && order && (
            <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-6">
                {paymentMethod === "stripe" ? "Pay with Card / Apple Pay / Klarna / Affirm" : "Pay with PayPal"}
              </h2>

              {paymentMethod === "stripe" && stripeClientSecret && (
                <StripePaymentForm clientSecret={stripeClientSecret} onSuccess={handlePaymentSuccess} />
              )}

              {paymentMethod === "paypal" && <PaypalButton orderId={order.id} onSuccess={handlePaymentSuccess} />}

              <button
                onClick={() => setStep("address")}
                className="text-[#C5C6C7] hover:text-white text-sm mt-6 transition-colors"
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
