// ============================================================================
// src/services/whatsappService.js
//
// Sends automated WhatsApp order notifications to both the store admin(s)
// and the customer using either:
//   1. Meta WhatsApp Business Cloud API (WHATSAPP_PROVIDER=meta)
//   2. Twilio WhatsApp API              (WHATSAPP_PROVIDER=twilio)
//
// Uses Node's built-in fetch() so no extra SDK packages are needed.
// ============================================================================

const {
  STORE_NAME,
  CLIENT_URL,
  WHATSAPP_ENABLED,
  WHATSAPP_PROVIDER,
  ADMIN_WHATSAPP_NUMBERS,
  DEFAULT_PHONE_COUNTRY_CODE,
  WHATSAPP_META_ACCESS_TOKEN,
  WHATSAPP_META_PHONE_NUMBER_ID,
  WHATSAPP_META_API_VERSION,
  WHATSAPP_META_CUSTOMER_TEMPLATE,
  WHATSAPP_META_ADMIN_TEMPLATE,
  WHATSAPP_META_STATUS_UPDATE_TEMPLATE,
  WHATSAPP_META_TEMPLATE_LANG,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_WHATSAPP_FROM,
} = require('../config/env');

function formatMoney(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatDate(dateValue) {
  try {
    return new Date(dateValue || Date.now()).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Normalizes a phone string into E.164 format (e.g. "+94771234567").
 * Handles local leading-0 formats when DEFAULT_PHONE_COUNTRY_CODE is configured.
 */
function normalizePhoneToE164(rawPhone) {
  if (!rawPhone) return null;
  let cleaned = String(rawPhone).trim().replace(/^whatsapp:/i, '');
  cleaned = cleaned.replace(/[\s\-().]/g, '');

  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  const defaultCC = DEFAULT_PHONE_COUNTRY_CODE.replace(/[^\d+]/g, '');
  const normalizedCC = defaultCC
    ? defaultCC.startsWith('+')
      ? defaultCC
      : `+${defaultCC}`
    : '';

  if (!cleaned.startsWith('+')) {
    if (cleaned.startsWith('0') && normalizedCC) {
      cleaned = `${normalizedCC}${cleaned.replace(/^0+/, '')}`;
    } else if (normalizedCC && cleaned.length <= 10) {
      cleaned = `${normalizedCC}${cleaned}`;
    } else {
      cleaned = `+${cleaned}`;
    }
  }

  // Strip any stray non-digits after leading '+'
  const digits = cleaned.slice(1).replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

function buildItemsSummary(items) {
  return (items || [])
    .map((item) => {
      const variant = item.scale ? ` (${item.scale})` : '';
      const lineTotal = item.lineTotal ?? item.price * item.quantity;
      return `• ${item.name}${variant} × ${item.quantity} — ${formatMoney(lineTotal)} (${formatMoney(item.price)} each)`;
    })
    .join('\n');
}

function buildAddressOneLine(addr = {}) {
  return [addr.fullName, addr.line1, addr.line2, addr.city, addr.state, addr.postalCode, addr.country]
    .filter(Boolean)
    .join(', ');
}

function buildCustomerWhatsAppMessage(order) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const recipientName =
    order.shippingAddress?.fullName ||
    order.customer?.firstName ||
    'Valued Customer';
  const isCod = order.paymentMethod === 'cod';

  const lines = [
    `✅ *Order Confirmed — ${STORE_NAME}*`,
    '',
    `Hi ${recipientName}, thank you for your order!`,
    '',
    `*Order ID:* #${shortId}`,
    `*Date:* ${formatDate(order.createdAt)}`,
    `*Payment:* ${isCod ? 'Cash on Delivery (Pay on Delivery)' : order.paymentMethod.toUpperCase()}`,
    '',
    '*Items Ordered:*',
    buildItemsSummary(order.items),
    '',
    `*Subtotal:* ${formatMoney(order.subtotal)}`,
    `*Shipping:* ${Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)}`,
    ...(Number(order.tax) > 0 ? [`*Tax:* ${formatMoney(order.tax)}`] : []),
    `*${isCod ? 'Total Due on Delivery' : 'Total'}:* ${formatMoney(order.total)}`,
    '',
    `*Delivery Address:* ${buildAddressOneLine(order.shippingAddress)}`,
    '',
    isCod
      ? 'Please keep your phone reachable and have the cash ready upon delivery.'
      : 'We will notify you once your package ships.',
    `Track your order: ${CLIENT_URL}/orders`,
  ];

  return lines.join('\n');
}

function buildAdminWhatsAppMessage(order) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const customerPhone = order.shippingAddress?.phone || order.customer?.phone || 'N/A';
  const isCod = order.paymentMethod === 'cod';

  const lines = [
    `🛒 *NEW ORDER RECEIVED — ${STORE_NAME}*`,
    '',
    `*Order ID:* #${shortId}`,
    `*Date:* ${formatDate(order.createdAt)}`,
    `*Payment:* ${isCod ? 'Cash on Delivery (PENDING)' : `${order.paymentMethod.toUpperCase()} (${order.paymentStatus.toUpperCase()})`}`,
    '',
    '*Customer:*',
    `• Name: ${customerName}`,
    `• Email: ${order.customer?.email || 'N/A'}`,
    `• Phone: ${customerPhone}`,
    '',
    '*Items Ordered:*',
    buildItemsSummary(order.items),
    '',
    `*Subtotal:* ${formatMoney(order.subtotal)}`,
    `*Shipping:* ${Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)}`,
    ...(Number(order.tax) > 0 ? [`*Tax:* ${formatMoney(order.tax)}`] : []),
    `*Grand Total:* ${formatMoney(order.total)}`,
    '',
    `*Shipping Address:* ${buildAddressOneLine(order.shippingAddress)}`,
    '',
    `Manage order: ${CLIENT_URL}/admin`,
  ];

  return lines.join('\n');
}

async function sendViaMeta({ toE164, text, templateName, templateParams }) {
  const url = `https://graph.facebook.com/${WHATSAPP_META_API_VERSION}/${WHATSAPP_META_PHONE_NUMBER_ID}/messages`;
  const recipientDigits = toE164.replace(/^\+/, '');

  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to: recipientDigits,
        type: 'template',
        template: {
          name: templateName,
          language: { code: WHATSAPP_META_TEMPLATE_LANG },
          components: [
            {
              type: 'body',
              parameters: templateParams.map((val) => ({ type: 'text', text: String(val) })),
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientDigits,
        type: 'text',
        text: {
          preview_url: false,
          body: text,
        },
      };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${WHATSAPP_META_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Meta WhatsApp API error: ${errMsg}`);
  }
  return data;
}

async function sendViaTwilio({ toE164, text }) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
  const fromValue = TWILIO_WHATSAPP_FROM.startsWith('whatsapp:')
    ? TWILIO_WHATSAPP_FROM
    : `whatsapp:${TWILIO_WHATSAPP_FROM}`;
  const toValue = `whatsapp:${toE164}`;

  const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');
  const form = new URLSearchParams({
    From: fromValue,
    To: toValue,
    Body: text,
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.message || `HTTP ${response.status}`;
    throw new Error(`Twilio WhatsApp API error: ${errMsg}`);
  }
  return data;
}

async function dispatchWhatsApp({ rawPhone, text, templateName, templateParams }) {
  if (!WHATSAPP_ENABLED) {
    return { status: 'skipped', reason: 'WhatsApp provider not configured' };
  }

  const toE164 = normalizePhoneToE164(rawPhone);
  if (!toE164) {
    return { status: 'skipped', reason: `Invalid or missing phone number (${rawPhone || 'empty'})` };
  }

  if (WHATSAPP_PROVIDER === 'meta') {
    await sendViaMeta({ toE164, text, templateName, templateParams });
    return { status: 'sent', provider: 'meta', to: toE164 };
  }

  if (WHATSAPP_PROVIDER === 'twilio') {
    await sendViaTwilio({ toE164, text });
    return { status: 'sent', provider: 'twilio', to: toE164 };
  }

  return { status: 'skipped', reason: 'Unsupported WhatsApp provider' };
}

function buildCompactItemsInline(items) {
  return (items || [])
    .map((item) => `${item.name}${item.scale ? ` (${item.scale})` : ''} x${item.quantity}`)
    .join(', ');
}

async function sendCustomerOrderWhatsApp(order) {
  const rawPhone = order.shippingAddress?.phone || order.customer?.phone;
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const recipientName = order.shippingAddress?.fullName || order.customer?.firstName || 'Customer';

  return dispatchWhatsApp({
    rawPhone,
    text: buildCustomerWhatsAppMessage(order),
    templateName: WHATSAPP_META_CUSTOMER_TEMPLATE || null,
    // Template parameter order if using an approved Meta template:
    // {{1}} customer name, {{2}} order ID, {{3}} items list, {{4}} total amount, {{5}} address
    templateParams: [
      recipientName,
      `#${shortId}`,
      buildCompactItemsInline(order.items),
      formatMoney(order.total),
      buildAddressOneLine(order.shippingAddress),
    ],
  });
}

async function sendAdminOrderWhatsApp(order) {
  if (!WHATSAPP_ENABLED) {
    return { status: 'skipped', reason: 'WhatsApp provider not configured' };
  }
  if (ADMIN_WHATSAPP_NUMBERS.length === 0) {
    return { status: 'skipped', reason: 'ADMIN_WHATSAPP_NUMBER not set' };
  }

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const customerPhone = order.shippingAddress?.phone || order.customer?.phone || 'N/A';

  const text = buildAdminWhatsAppMessage(order);
  const templateParams = [
    `#${shortId}`,
    customerName,
    customerPhone,
    buildCompactItemsInline(order.items),
    formatMoney(order.total),
    buildAddressOneLine(order.shippingAddress),
  ];

  const results = await Promise.allSettled(
    ADMIN_WHATSAPP_NUMBERS.map((adminPhone) =>
      dispatchWhatsApp({
        rawPhone: adminPhone,
        text,
        templateName: WHATSAPP_META_ADMIN_TEMPLATE || null,
        templateParams,
      })
    )
  );

  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length === results.length) {
    throw failed[0].reason;
  }

  return {
    status: 'sent',
    provider: WHATSAPP_PROVIDER,
    to: ADMIN_WHATSAPP_NUMBERS.join(', '),
    ...(failed.length > 0 ? { partialFailures: failed.length } : {}),
  };
}

function buildStatusTransitionLabel(previousStatus, currentStatus) {
  const curr = String(currentStatus || '').toUpperCase();
  const prev = previousStatus ? String(previousStatus).toUpperCase() : '';
  return prev && prev !== curr ? `${prev} → ${curr}` : curr;
}

function buildCustomerStatusUpdateWhatsAppMessage(order, changes = {}) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const recipientName =
    order.shippingAddress?.fullName ||
    order.customer?.firstName ||
    'Valued Customer';
  const orderStatus = String(order.orderStatus || 'processing').toLowerCase();
  const paymentStatus = String(order.paymentStatus || 'pending').toLowerCase();
  const note = typeof changes.note === 'string' ? changes.note.trim() : '';

  let headline = `🔔 *Order Update — ${STORE_NAME}*`;
  let summaryLine = `Hi ${recipientName}, here is an update on your order #${shortId}.`;

  if (orderStatus === 'delivered' && paymentStatus === 'paid') {
    headline = `📦✅ *Order Delivered & Paid — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, great news! Your order #${shortId} has been delivered and your payment of ${formatMoney(order.total)} is confirmed as paid. Thank you for shopping with us!`;
  } else if (orderStatus === 'delivered') {
    headline = `📦 *Order Delivered — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been delivered! We hope you enjoy your items.`;
  } else if (orderStatus === 'shipped') {
    headline = `🚚 *Order Shipped — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been shipped and is on its way!`;
  } else if (orderStatus === 'cancelled') {
    headline = `❌ *Order Cancelled — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, your order #${shortId} has been cancelled. Reply here if you have any questions.`;
  } else if (paymentStatus === 'paid') {
    headline = `💳 *Payment Confirmed — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, we have confirmed your payment of ${formatMoney(order.total)} for order #${shortId}.`;
  } else if (paymentStatus === 'refunded') {
    headline = `💸 *Payment Refunded — ${STORE_NAME}*`;
    summaryLine = `Hi ${recipientName}, your payment for order #${shortId} has been refunded.`;
  }

  const lines = [
    headline,
    '',
    summaryLine,
    '',
    `*Order ID:* #${shortId}`,
    `*Payment Status:* ${buildStatusTransitionLabel(changes.previousPaymentStatus, order.paymentStatus)}`,
    `*Fulfillment Status:* ${buildStatusTransitionLabel(changes.previousOrderStatus, order.orderStatus)}`,
    ...(note ? ['', `*Note:* ${note}`] : []),
    '',
    '*Items:*',
    buildItemsSummary(order.items),
    '',
    `*Total:* ${formatMoney(order.total)}`,
    `View your order: ${CLIENT_URL}/orders`,
  ];

  return lines.join('\n');
}

function buildCustomerStatusUpdateWhatsAppUrl(order, changes = {}) {
  const rawPhone = order.shippingAddress?.phone || order.customer?.phone;
  const toE164 = normalizePhoneToE164(rawPhone);
  if (!toE164) return null;
  const digits = toE164.replace(/^\+/, '');
  const text = buildCustomerStatusUpdateWhatsAppMessage(order, changes);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

async function sendCustomerOrderStatusUpdateWhatsApp(order, changes = {}) {
  const rawPhone = order.shippingAddress?.phone || order.customer?.phone;
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const recipientName = order.shippingAddress?.fullName || order.customer?.firstName || 'Customer';

  return dispatchWhatsApp({
    rawPhone,
    text: buildCustomerStatusUpdateWhatsAppMessage(order, changes),
    templateName: WHATSAPP_META_STATUS_UPDATE_TEMPLATE || null,
    // Template parameter order if using an approved Meta template:
    // {{1}} customer name, {{2}} order ID, {{3}} payment status, {{4}} fulfillment status, {{5}} total
    templateParams: [
      recipientName,
      `#${shortId}`,
      String(order.paymentStatus || 'pending').toUpperCase(),
      String(order.orderStatus || 'processing').toUpperCase(),
      formatMoney(order.total),
    ],
  });
}

module.exports = {
  normalizePhoneToE164,
  sendCustomerOrderWhatsApp,
  sendAdminOrderWhatsApp,
  buildCustomerStatusUpdateWhatsAppMessage,
  buildCustomerStatusUpdateWhatsAppUrl,
  sendCustomerOrderStatusUpdateWhatsApp,
};
