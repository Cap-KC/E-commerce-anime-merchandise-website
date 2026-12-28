// ============================================================================
// src/app/pages/CheckoutPage.tsx
//
// Production Checkout Flow supporting:
//   - Cash on Delivery (COD): active by default (COD-only mode hides online
//     payment options cleanly until you set COD_ONLY_MODE=false on the server)
//   - Stripe & PayPal: automatically appear once COD_ONLY_MODE=false and keys
//     are configured
// ============================================================================

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Banknote, Building2, CreditCard, Loader2, ShieldCheck, Truck } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { api, ApiError } from "../../lib/api";
import { isStripeFrontendConfigured } from "../../lib/stripe";
import { validateShippingAddressForm } from "../../lib/validation";
import { StripePaymentForm } from "../components/StripePaymentForm";
import { PaypalButton, isPaypalFrontendConfigured } from "../components/PaypalButton";
import type { Order, PaymentConfig, PaymentMethod, ShippingAddress } from "../../lib/types";

type Step = "address" | "payment";

const EMPTY_ADDRESS: ShippingAddress = {
  fullName: "",
  line1: "",
  city: "",
  postalCode: "",
  country: "",
  phone: "",
};

const DEFAULT_CONFIG: PaymentConfig = {
  codOnlyMode: true,
  stripeEnabled: false,
  paypalEnabled: false,
  codEnabled: true,
  codFee: 0,
  codMaxAmount: 0,
  freeShippingThreshold: 75,
  flatShippingRate: 9.99,
  taxRate: 0,
};

export function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [config, setConfig] = useState<PaymentConfig>(DEFAULT_CONFIG);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  const [step, setStep] = useState<Step>("address");
  const [address, setAddress] = useState<ShippingAddress>(EMPTY_ADDRESS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [order, setOrder] = useState<Order | null>(null);
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(null);

  const isCodOnly = config.codOnlyMode !== false;
  const stripeAvailable = !isCodOnly && config.stripeEnabled && isStripeFrontendConfigured;
  const paypalAvailable = !isCodOnly && config.paypalEnabled && isPaypalFrontendConfigured;
  const codOverLimit = config.codMaxAmount > 0 && cart.subtotal > config.codMaxAmount;
  const codAvailable = config.codEnabled && !codOverLimit;
  const showOnlineOptions = !isCodOnly && (stripeAvailable || paypalAvailable);

  useEffect(() => {
    api
      .get<PaymentConfig>("/payments/config")
      .then((data) => {
        setConfig(data);
        const codOnly = data.codOnlyMode !== false;
        const canStripe = !codOnly && data.stripeEnabled && isStripeFrontendConfigured;
        const canPaypal = !codOnly && data.paypalEnabled && isPaypalFrontendConfigured;
        const canCod = data.codEnabled && !(data.codMaxAmount > 0 && cart.subtotal > data.codMaxAmount);
        if (codOnly) {
          setPaymentMethod("cod");
        } else if (canStripe) {
          setPaymentMethod("stripe");
        } else if (canPaypal) {
          setPaymentMethod("paypal");
        } else if (canCod) {
          setPaymentMethod("cod");
        }
      })
      .catch(() => {
        setConfig(DEFAULT_CONFIG);
        setPaymentMethod("cod");
      })
      .finally(() => setIsLoadingConfig(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pricing = useMemo(() => {
    if (order) {
      return {
        subtotal: order.subtotal,
        shipping: order.shipping,
        tax: order.tax,
        total: order.total,
      };
    }
    const subtotal = cart.subtotal;
    const baseShipping = subtotal >= config.freeShippingThreshold ? 0 : config.flatShippingRate;
    const shipping = Math.round((baseShipping + (paymentMethod === "cod" ? config.codFee : 0)) * 100) / 100;
    const tax = Math.round(subtotal * config.taxRate * 100) / 100;
    const total = Math.round((subtotal + shipping + tax) * 100) / 100;
    return { subtotal, shipping, tax, total };
  }, [order, cart.subtotal, config, paymentMethod]);

  function updateAddressField(field: keyof ShippingAddress, value: string) {
    setAddress((prev) => ({ ...prev, [field]: value }));
  }

  async function handleContinueOrPlaceOrder() {
    const errors = validateShippingAddressForm(address);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const chosenMethod: PaymentMethod = isCodOnly ? "cod" : paymentMethod;

    setIsSubmitting(true);
    try {
      const { order: createdOrder } = await api.post<{ order: Order }>("/orders", {
        shippingAddress: address,
        paymentMethod: chosenMethod,
      });

      setOrder(createdOrder);

      if (chosenMethod === "cod") {
        await refreshCart();
        toast.success("Order placed! Confirmation sent to your email & WhatsApp.");
        navigate(`/order-confirmation?orderId=${encodeURIComponent(createdOrder.id)}`);
        return;
      }

      if (chosenMethod === "stripe") {
        const intent = await api.post<{ clientSecret: string }>("/payments/stripe/create-payment-intent", {
          orderId: createdOrder.id,
        });
        setStripeClientSecret(intent.clientSecret);
      }

      setStep("payment");
    } catch (err) {
      if (err instanceof ApiError && err.details) setFieldErrors(err.details);
      toast.error(err instanceof ApiError ? err.message : "Could not start checkout. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleOnlinePaymentSuccess() {
    if (!order) return;
    await refreshCart();
    toast.success("Payment successful! Your order is confirmed.");
    navigate(`/order-confirmation?orderId=${encodeURIComponent(order.id)}`);
  }

  if (cart.items.length === 0 && step === "address") {
    return (
      <div className="bg-[#0B0C10] min-h-[60vh] flex items-center justify-center text-[#C5C6C7]">
        Your cart is empty — add something before checking out.
      </div>
    );
  }

  const noPaymentMethodAvailable = !stripeAvailable && !paypalAvailable && !codAvailable;

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-12">
      <div className="max-w-[960px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-10">
        <div>
          <h1 className="text-4xl font-bold text-white mb-8">Checkout</h1>

          {step === "address" && (
            <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-6">Shipping Address</h2>
              <div className="space-y-4">
                <AddressField label="Full Name" field="fullName" address={address} errors={fieldErrors} onChange={updateAddressField} />
                <AddressField label="Street Address" field="line1" address={address} errors={fieldErrors} onChange={updateAddressField} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AddressField label="City" field="city" address={address} errors={fieldErrors} onChange={updateAddressField} />
                  <AddressField label="Postal / ZIP Code" field="postalCode" address={address} errors={fieldErrors} onChange={updateAddressField} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AddressField label="Country" field="country" address={address} errors={fieldErrors} onChange={updateAddressField} />
                  <AddressField
                    label="Phone / WhatsApp Number"
                    field="phone"
                    placeholder="e.g. +94 77 123 4567"
                    helperText="Include your country code to receive order updates on WhatsApp."
                    address={address}
                    errors={fieldErrors}
                    onChange={updateAddressField}
                  />
                </div>
              </div>

              <h2 className="text-xl font-bold text-white mt-8 mb-4">Payment Method</h2>

              {isLoadingConfig ? (
                <p className="text-sm text-[#C5C6C7] mb-6">Loading available payment methods...</p>
              ) : showOnlineOptions ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <PaymentMethodOption
                    label="Cash on Delivery"
                    subtitle={
                      codOverLimit
                        ? `Max $${config.codMaxAmount.toFixed(0)} order`
                        : config.codFee > 0
                        ? `+$${config.codFee.toFixed(2)} COD fee`
                        : "Pay cash at your door"
                    }
                    icon={<Banknote className="w-5 h-5" />}
                    selected={paymentMethod === "cod"}
                    disabled={!codAvailable}
                    onSelect={() => setPaymentMethod("cod")}
                  />

                  <PaymentMethodOption
                    label="Card / Express"
                    subtitle={stripeAvailable ? "Visa, Mastercard, Apple Pay" : "Currently unavailable"}
                    icon={<CreditCard className="w-5 h-5" />}
                    selected={paymentMethod === "stripe"}
                    disabled={!stripeAvailable}
                    onSelect={() => setPaymentMethod("stripe")}
                  />

                  <PaymentMethodOption
                    label="PayPal"
                    subtitle={paypalAvailable ? "PayPal & Pay Later" : "Currently unavailable"}
                    icon={<Building2 className="w-5 h-5" />}
                    selected={paymentMethod === "paypal"}
                    disabled={!paypalAvailable}
                    onSelect={() => setPaymentMethod("paypal")}
                  />
                </div>
              ) : (
                <div className="mb-6">
                  <div className="flex items-center justify-between gap-4 border-2 border-[#FF6B35] bg-[#FF6B35]/10 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-[#FF6B35]">
                        <Banknote className="w-6 h-6" />
                      </span>
                      <div>
                        <p className="text-white font-semibold">Cash on Delivery (COD)</p>
                        <p className="text-xs text-[#C5C6C7]">
                          {codOverLimit
                            ? `Available for orders up to $${config.codMaxAmount.toFixed(0)}`
                            : config.codFee > 0
                            ? `Pay cash upon delivery (+$${config.codFee.toFixed(2)} COD fee)`
                            : "Pay with cash when your order is delivered to your door"}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wide bg-[#FF6B35] text-white px-2.5 py-1 rounded-full shrink-0">
                      Selected
                    </span>
                  </div>
                </div>
              )}

              {paymentMethod === "cod" && codAvailable && (
                <div className="mb-6 bg-[#0B0C10]/70 border border-[#FF6B35]/30 rounded-lg p-4 flex items-start gap-3 text-sm text-[#C5C6C7]">
                  <Truck className="w-5 h-5 text-[#FF6B35] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-semibold mb-1">Cash on Delivery — Order Confirmation Included</p>
                    <p>
                      Pay <strong className="text-white">${pricing.total.toFixed(2)}</strong> in cash to the courier
                      when your package arrives. You will receive your order details via email and WhatsApp after
                      placing your order.
                    </p>
                  </div>
                </div>
              )}

              {noPaymentMethodAvailable && (
                <div className="mb-6 bg-red-500/10 border border-red-500/40 text-red-300 rounded-lg p-4 text-sm">
                  {codOverLimit
                    ? `Cash on Delivery is available for orders up to $${config.codMaxAmount.toFixed(2)}.`
                    : "No payment methods are currently available for this order total."}
                </div>
              )}

              <button
                onClick={handleContinueOrPlaceOrder}
                disabled={isSubmitting || isLoadingConfig || noPaymentMethodAvailable}
                className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {paymentMethod === "cod" ? "Placing Order..." : "Preparing Payment..."}
                  </>
                ) : paymentMethod === "cod" ? (
                  `Place Order (Cash on Delivery) — $${pricing.total.toFixed(2)}`
                ) : (
                  "Continue to Secure Payment"
                )}
              </button>
            </div>
          )}

          {step === "payment" && order && !isCodOnly && (
            <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="text-[#FF6B35] w-6 h-6" />
                  {paymentMethod === "stripe" ? "Secure Card Payment" : "Pay with PayPal"}
                </h2>
                <span className="text-xs bg-[#FF6B35]/20 text-[#FF6B35] border border-[#FF6B35]/40 px-2.5 py-1 rounded-full font-mono">
                  Order #{order.id.slice(0, 8)}
                </span>
              </div>

              {paymentMethod === "stripe" && stripeClientSecret && (
                <StripePaymentForm
                  clientSecret={stripeClientSecret}
                  orderId={order.id}
                  total={order.total}
                  onSuccess={handleOnlinePaymentSuccess}
                />
              )}

              {paymentMethod === "paypal" && (
                <PaypalButton orderId={order.id} onSuccess={handleOnlinePaymentSuccess} />
              )}

              <button
                onClick={() => {
                  setStep("address");
                  setOrder(null);
                  setStripeClientSecret(null);
                }}
                disabled={isSubmitting}
                className="text-[#C5C6C7] hover:text-white text-sm mt-6 transition-colors block"
              >
                ← Back to shipping &amp; payment method
              </button>
            </div>
          )}
        </div>

        {/* Order summary sidebar */}
        <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 h-fit sticky top-24">
          <h2 className="text-lg font-bold text-white mb-4">Order Summary</h2>
          <div className="space-y-3 mb-4">
            {(order ? order.items : cart.items).map((item) => (
              <div key={`${item.productId}-${item.scale || "default"}`} className="flex justify-between gap-3 text-sm">
                <span className="text-[#C5C6C7]">
                  {item.name}
                  {item.scale ? ` (${item.scale})` : ""} × {item.quantity}
                </span>
                <span className="text-white shrink-0">${item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#C5C6C7]">
              <span>Subtotal</span>
              <span className="text-white">${pricing.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#C5C6C7]">
              <span>
                Shipping{paymentMethod === "cod" && config.codFee > 0 ? " + COD fee" : ""}
              </span>
              <span className="text-white">
                {pricing.shipping === 0 ? "FREE" : `$${pricing.shipping.toFixed(2)}`}
              </span>
            </div>
            {pricing.tax > 0 && (
              <div className="flex justify-between text-[#C5C6C7]">
                <span>Estimated Tax</span>
                <span className="text-white">${pricing.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-white/10 pt-3 mt-2 flex justify-between font-bold text-base">
              <span className="text-white">Total</span>
              <span className="text-[#FF6B35]">${pricing.total.toFixed(2)}</span>
            </div>
          </div>

          <p className="text-xs text-[#C5C6C7] mt-4">
            Free standard shipping on orders over ${config.freeShippingThreshold.toFixed(0)}.
          </p>
        </div>
      </div>
    </div>
  );
}

function AddressField({
  label,
  field,
  placeholder,
  helperText,
  address,
  errors,
  onChange,
}: {
  label: string;
  field: keyof ShippingAddress;
  placeholder?: string;
  helperText?: string;
  address: ShippingAddress;
  errors: Record<string, string>;
  onChange: (field: keyof ShippingAddress, value: string) => void;
}) {
  return (
    <div>
      <label className="block text-white mb-2 text-sm">{label}</label>
      <input
        type="text"
        placeholder={placeholder}
        value={address[field] || ""}
        onChange={(e) => onChange(field, e.target.value)}
        className={`w-full bg-[#0B0C10] border rounded-lg py-3 px-4 text-white placeholder:text-[#C5C6C7]/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35] transition-all ${
          errors[field] ? "border-red-500" : "border-white/10"
        }`}
      />
      {helperText && !errors[field] && <p className="text-[#C5C6C7]/80 text-xs mt-1">{helperText}</p>}
      {errors[field] && <p className="text-red-400 text-xs mt-1">{errors[field]}</p>}
    </div>
  );
}

function PaymentMethodOption({
  label,
  subtitle,
  icon,
  selected,
  disabled,
  onSelect,
}: {
  label: string;
  subtitle: string;
  icon: ReactNode;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={`flex flex-col gap-1.5 border-2 rounded-lg p-4 text-left transition-all ${
        disabled
          ? "border-white/5 bg-white/[0.02] opacity-45 cursor-not-allowed"
          : selected
          ? "border-[#FF6B35] bg-[#FF6B35]/10"
          : "border-white/10 hover:border-white/30"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="text-[#FF6B35]">{icon}</span>
        <span className="text-sm text-white font-semibold">{label}</span>
      </div>
      <span className="text-xs text-[#C5C6C7]">{subtitle}</span>
    </button>
  );
}
