// ============================================================================
// src/controllers/paymentController.js
//
// Handles turning an Order into an actual charge.
//
// STRIPE covers credit/debit cards, Apple Pay, Google Pay, AND "Buy Now,
// Pay Later" options like Klarna and Affirm - all through one API called
// "PaymentIntents". We don't have to write separate code for each payment
// method: Stripe automatically shows the customer whichever methods are
// eligible for the order amount/currency (Klarna/Affirm typically appear
// for larger purchases like $200+ scale figures, which is exactly what
// this store sells).
//
// PAYPAL is handled separately using PayPal's own "Orders" API, since
// PayPal is not one of the payment methods inside Stripe.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const stripe = require('../config/stripeClient');
const paypalClient = require('../config/paypalClient');
const { STRIPE_WEBHOOK_SECRET } = require('../config/env');
const orderRepository = require('../repositories/orderRepository');

/**
 * POST /api/payments/charge
 * Body: { orderId, cardNumber, expiry, cvc, amount, method }
 *
 * Local Sandbox Endpoint: Processes a simulated mock payment for testing
 * checkout without needing external payment provider keys.
 */
const chargeMockPayment = asyncHandler(async (req, res) => {
  const { orderId, cardNumber } = req.body;

  if (!orderId) {
    throw new ApiError(400, 'Order ID is required.');
  }

  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  // Security check: ensure order belongs to logged-in user
  if (order.userId !== req.user.id) {
    throw new ApiError(403, 'This is not your order.');
  }

  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'This order has already been paid.');
  }

  // Simulate card decline if card number ends in '0000'
  const sanitizedCard = cardNumber ? String(cardNumber).replace(/\s+/g, '') : '';
  if (sanitizedCard.endsWith('0000')) {
    throw new ApiError(400, 'Your card was declined. Use a different card number to test.');
  }

  // Generate simulated transaction ID
  const transactionId = `txn_mock_${Math.random().toString(36).substring(2, 10)}`;

  // Mark order as paid in the database repository
  await orderRepository.update(order.id, {
    paymentStatus: 'paid',
    paymentIntentId: transactionId,
  });

  res.json({
    success: true,
    transactionId,
    message: 'Mock payment processed successfully.',
  });
});

/**
 * POST /api/payments/stripe/create-payment-intent
 * Body: { orderId }
 *
 * Creates a Stripe "PaymentIntent" for the order's total. The frontend
 * takes the returned "clientSecret" and hands it to Stripe.js, which
 * securely collects the customer's card/Apple Pay/Klarna/Affirm details
 * WITHOUT that sensitive data ever passing through our own server.
 */
const createStripePaymentIntent = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'This order has already been paid.');

  // Stripe wants amounts in the smallest currency unit (cents for USD),
  // never as a decimal dollar amount.
  const amountInCents = Math.round(order.total * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: 'usd',
    // "automatic_payment_methods" tells Stripe to figure out - based on the
    // amount, currency, and what you've turned on in your Stripe Dashboard
    // (Settings > Payment methods) - which methods to offer. This is what
    // surfaces Apple Pay, Google Pay, Klarna, and Affirm automatically,
    // without us hard-coding a list here.
    automatic_payment_methods: { enabled: true },
    metadata: {
      // Storing our own order id lets the webhook below look the order
      // back up once payment succeeds.
      orderId: order.id,
      userId: order.userId,
    },
  });

  // Remember the PaymentIntent id on the order so we can cross-check it later.
  await orderRepository.update(order.id, { paymentIntentId: paymentIntent.id });

  res.json({
    success: true,
    data: {
      clientSecret: paymentIntent.client_secret,
      publishableKeyNote: 'Use your Stripe PUBLISHABLE key (not the secret key) on the frontend.',
    },
  });
});

/**
 * POST /api/payments/stripe/webhook
 *
 * Stripe calls this URL directly (not the browser) once a payment
 * succeeds or fails. This is the SAFEST way to confirm payment - the
 * frontend simply telling us "hey, it worked!" could be faked, but a
 * webhook request signed with our STRIPE_WEBHOOK_SECRET cannot be.
 *
 * NOTE: this route must receive the RAW request body (not JSON-parsed) so
 * Stripe's signature check works - see the app.use(express.raw(...)) line
 * for this specific route in src/app.js.
 */
const stripeWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'];

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    // If the signature doesn't match, this request did NOT genuinely come
    // from Stripe - reject it immediately.
    throw new ApiError(400, `Webhook signature verification failed: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata?.orderId;
    if (orderId) {
      await orderRepository.update(orderId, { paymentStatus: 'paid' });
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata?.orderId;
    if (orderId) {
      await orderRepository.update(orderId, { paymentStatus: 'failed' });
    }
  }

  // Stripe just wants a 200 response to know we received the event.
  res.json({ received: true });
});

/**
 * GET /api/payments/stripe/status/:orderId
 * A simple fallback the frontend can poll right after Stripe.js confirms
 * payment client-side, in case the webhook hasn't arrived yet (webhooks
 * are usually near-instant, but this keeps the UI responsive either way).
 */
const getPaymentStatus = asyncHandler(async (req, res) => {
  const order = await orderRepository.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');

  res.json({ success: true, data: { paymentStatus: order.paymentStatus, orderStatus: order.orderStatus } });
});

/**
 * POST /api/payments/paypal/create-order
 * Body: { orderId }
 * Creates the matching PayPal order so the frontend can render the PayPal
 * approval buttons.
 */
const createPaypalOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'This order has already been paid.');

  const paypalOrder = await paypalClient.createOrder(order.total, order.id);

  await orderRepository.update(order.id, { paymentIntentId: paypalOrder.id });

  res.json({ success: true, data: { paypalOrderId: paypalOrder.id } });
});

/**
 * POST /api/payments/paypal/capture-order
 * Body: { orderId, paypalOrderId }
 * Called after the customer approves the payment in the PayPal popup -
 * this actually finalizes ("captures") the charge.
 */
const capturePaypalOrder = asyncHandler(async (req, res) => {
  const { orderId, paypalOrderId } = req.body;

  const order = await orderRepository.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId !== req.user.id) throw new ApiError(403, 'This is not your order.');

  const captureResult = await paypalClient.captureOrder(paypalOrderId);

  const succeeded = captureResult.status === 'COMPLETED';
  await orderRepository.update(order.id, { paymentStatus: succeeded ? 'paid' : 'failed' });

  if (!succeeded) {
    throw new ApiError(402, 'PayPal payment was not completed.');
  }

  res.json({ success: true, message: 'Payment captured successfully.', data: { order: await orderRepository.findById(order.id) } });
});

module.exports = {
  chargeMockPayment,
  createStripePaymentIntent,
  stripeWebhook,
  getPaymentStatus,
  createPaypalOrder,
  capturePaypalOrder,
};