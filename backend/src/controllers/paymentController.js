// ============================================================================
// src/controllers/paymentController.js
//
// Production-safe payment handlers for Stripe, PayPal, and store checkout
// configuration (including Cash on Delivery availability & fees).
// All mock / unverified payment bypass endpoints have been removed.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const stripe = require('../config/stripeClient');
const paypalClient = require('../config/paypalClient');
const productRepository = require('../repositories/productRepository');
const orderRepository = require('../repositories/orderRepository');
const { notifyOrderPlacedInBackground } = require('../services/notificationService');
const {
  COD_ONLY_MODE,
  STRIPE_ENABLED,
  STRIPE_WEBHOOK_SECRET,
  PAYPAL_ENABLED,
  COD_ENABLED,
  COD_FEE,
  COD_MAX_AMOUNT,
  FREE_SHIPPING_THRESHOLD,
  FLAT_SHIPPING_RATE,
  TAX_RATE,
  STORE_WHATSAPP_NUMBER,
} = require('../config/env');

/** Re-verifies stock before initiating or capturing an online payment. */
async function assertOrderStockAvailable(order) {
  const totalsByProduct = new Map();
  for (const item of order.items) {
    if (!item.productId) continue;
    const prev = totalsByProduct.get(item.productId) || { name: item.name, quantity: 0 };
    totalsByProduct.set(item.productId, { name: item.name, quantity: prev.quantity + item.quantity });
  }

  for (const [productId, { name, quantity }] of totalsByProduct.entries()) {
    const product = await productRepository.findById(productId);
    if (!product || product.stock < quantity) {
      throw new ApiError(409, `"${name}" no longer has enough stock available.`);
    }
  }
}

/**
 * GET /api/payments/config
 * Public endpoint telling the frontend which payment gateways and shipping/COD
 * rules are currently active on this server.
 */
const getPaymentConfig = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      codOnlyMode: COD_ONLY_MODE,
      stripeEnabled: STRIPE_ENABLED,
      paypalEnabled: PAYPAL_ENABLED,
      codEnabled: COD_ENABLED,
      codFee: COD_FEE,
      codMaxAmount: COD_MAX_AMOUNT,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      flatShippingRate: FLAT_SHIPPING_RATE,
      taxRate: TAX_RATE,
      storeWhatsAppNumber: STORE_WHATSAPP_NUMBER,
    },
  });
});

/**
 * POST /api/payments/stripe/create-payment-intent
 * Body: { orderId }
 */
const createStripePaymentIntent = asyncHandler(async (req, res) => {
  if (!stripe || !STRIPE_ENABLED) {
    throw new ApiError(503, 'Stripe payments are not configured on this server.');
  }

  const { orderId } = req.body;
  if (!orderId) throw new ApiError(400, 'orderId is required.');

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');
  if (order.paymentMethod !== 'stripe') throw new ApiError(400, 'This order was not created for Stripe payment.');
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'This order has already been paid.');
  if (order.orderStatus === 'cancelled') throw new ApiError(400, 'This order has been cancelled.');

  await assertOrderStockAvailable(order);

  const amountInCents = Math.round(order.total * 100);
  if (amountInCents < 50) {
    throw new ApiError(400, 'Order total is below Stripe minimum charge ($0.50).');
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: 'usd',
    automatic_payment_methods: { enabled: true },
    metadata: {
      orderId: order.id,
      userId: order.userId,
    },
  });

  await orderRepository.update(order.id, { paymentIntentId: paymentIntent.id });

  res.json({
    success: true,
    data: {
      clientSecret: paymentIntent.client_secret,
    },
  });
});

/**
 * POST /api/payments/stripe/webhook
 * Cryptographically verified Stripe webhook handler.
 */
const stripeWebhook = asyncHandler(async (req, res) => {
  if (!stripe || !STRIPE_WEBHOOK_SECRET || STRIPE_WEBHOOK_SECRET.includes('your_')) {
    throw new ApiError(500, 'Stripe webhook is not configured.');
  }

  const signature = req.headers['stripe-signature'];
  if (!signature) {
    throw new ApiError(400, 'Missing stripe-signature header.');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    throw new ApiError(400, `Webhook signature verification failed: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata?.orderId;
    if (orderId) {
      const order = await orderRepository.findById(orderId);
      const expectedCents = order ? Math.round(order.total * 100) : 0;
      if (order && paymentIntent.amount_received >= expectedCents) {
        const wasAlreadyPaid = order.paymentStatus === 'paid';
        const confirmedOrder = await orderRepository.confirmPayment(orderId, { paymentIntentId: paymentIntent.id });
        if (!wasAlreadyPaid && confirmedOrder) {
          notifyOrderPlacedInBackground(confirmedOrder);
        }
      } else {
        console.error(`[StripeWebhook] Amount mismatch or missing order for ${orderId}`);
      }
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata?.orderId;
    if (orderId) {
      await orderRepository.update(orderId, { paymentStatus: 'failed' });
    }
  }

  if (event.type === 'charge.refunded') {
    const charge = event.data.object;
    const orderId = charge.metadata?.orderId;
    if (orderId) {
      await orderRepository.updateStatus(orderId, { paymentStatus: 'refunded' });
    }
  }

  res.json({ received: true });
});

/**
 * GET /api/payments/stripe/status/:orderId
 */
const getPaymentStatus = asyncHandler(async (req, res) => {
  const order = await orderRepository.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'This is not your order.');
  }

  res.json({
    success: true,
    data: {
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
    },
  });
});

/**
 * POST /api/payments/paypal/create-order
 * Body: { orderId }
 */
const createPaypalOrder = asyncHandler(async (req, res) => {
  if (!PAYPAL_ENABLED) {
    throw new ApiError(503, 'PayPal payments are not configured on this server.');
  }

  const { orderId } = req.body;
  if (!orderId) throw new ApiError(400, 'orderId is required.');

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');
  if (order.paymentMethod !== 'paypal') throw new ApiError(400, 'This order was not created for PayPal payment.');
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'This order has already been paid.');
  if (order.orderStatus === 'cancelled') throw new ApiError(400, 'This order has been cancelled.');

  await assertOrderStockAvailable(order);

  const paypalOrder = await paypalClient.createOrder(order.total, order.id);
  await orderRepository.update(order.id, { paymentIntentId: paypalOrder.id });

  res.json({ success: true, data: { paypalOrderId: paypalOrder.id } });
});

/**
 * POST /api/payments/paypal/capture-order
 * Body: { orderId, paypalOrderId }
 * Strictly verifies paypalOrderId belongs to this order and captured amount matches.
 */
const capturePaypalOrder = asyncHandler(async (req, res) => {
  if (!PAYPAL_ENABLED) {
    throw new ApiError(503, 'PayPal payments are not configured on this server.');
  }

  const { orderId, paypalOrderId } = req.body;
  if (!orderId || !paypalOrderId) {
    throw new ApiError(400, 'orderId and paypalOrderId are required.');
  }

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');
  if (order.paymentMethod !== 'paypal') throw new ApiError(400, 'This order was not created for PayPal payment.');
  if (order.paymentStatus === 'paid') {
    return res.json({ success: true, message: 'Order already paid.', data: { order } });
  }

  // Critical integrity check: prevent substituting a cheaper PayPal order ID
  if (!order.paymentIntentId || order.paymentIntentId !== paypalOrderId) {
    throw new ApiError(400, 'PayPal order ID does not match this order.');
  }

  await assertOrderStockAvailable(order);

  const captureResult = await paypalClient.captureOrder(paypalOrderId);
  const captureUnit = captureResult?.purchase_units?.[0];
  const capture = captureUnit?.payments?.captures?.[0];
  const capturedValue = capture?.amount?.value ? Number(capture.amount.value) : null;
  const succeeded =
    captureResult.status === 'COMPLETED' &&
    capturedValue !== null &&
    Math.abs(capturedValue - order.total) < 0.01;

  if (!succeeded) {
    await orderRepository.update(order.id, { paymentStatus: 'failed' });
    throw new ApiError(402, 'PayPal payment could not be verified or completed.');
  }

  const confirmedOrder = await orderRepository.confirmPayment(order.id, { paymentIntentId: paypalOrderId });
  notifyOrderPlacedInBackground(confirmedOrder);

  res.json({
    success: true,
    message: 'Payment captured successfully.',
    data: { order: confirmedOrder },
  });
});

module.exports = {
  getPaymentConfig,
  createStripePaymentIntent,
  stripeWebhook,
  getPaymentStatus,
  createPaypalOrder,
  capturePaypalOrder,
};