// ============================================================================
// src/config/paypalClient.js
//
// A minimal wrapper around PayPal's REST "Orders v2" API. We call it
// directly with fetch() instead of installing PayPal's SDK - the REST API
// is simple enough (2 endpoints: create order, capture order) that a small
// hand-written client is easier to read and debug for a beginner than a
// large SDK.
//
// Docs: https://developer.paypal.com/docs/api/orders/v2/
// ============================================================================

const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV } = require('./env');

// PayPal has two environments: a "sandbox" for testing with fake money,
// and "live" for real transactions.
const BASE_URL =
  PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

/**
 * PayPal uses OAuth2: we exchange our client ID + secret for a short-lived
 * access token, then attach that token to every subsequent API call.
 */
async function getAccessToken() {
  const credentials = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');

  const response = await fetch(`${BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error('Failed to authenticate with PayPal.');
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Creates a PayPal order for the given amount. The frontend then shows the
 * PayPal buttons, which redirect the customer to approve the payment using
 * the order id this returns.
 */
async function createOrder(amountUsd, orderId) {
  const accessToken = await getAccessToken();

  const response = await fetch(`${BASE_URL}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          // We store OUR OWN order id as a reference so that when PayPal
          // notifies us the payment succeeded, we know which order to mark
          // as paid.
          reference_id: orderId,
          amount: { currency_code: 'USD', value: amountUsd.toFixed(2) },
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`PayPal order creation failed: ${errorBody}`);
  }

  return response.json();
}

/**
 * Captures (actually charges) a previously-created & customer-approved
 * PayPal order.
 */
async function captureOrder(paypalOrderId) {
  const accessToken = await getAccessToken();

  const response = await fetch(`${BASE_URL}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`PayPal capture failed: ${errorBody}`);
  }

  return response.json();
}

module.exports = { createOrder, captureOrder };
