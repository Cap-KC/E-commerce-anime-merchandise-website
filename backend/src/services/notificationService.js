// ============================================================================
// src/services/notificationService.js
//
// Coordinates all order notifications (Email + WhatsApp to both Admin and
// Customer). Runs all channels concurrently via Promise.allSettled so one
// misconfigured or temporarily unreachable channel never breaks checkout or
// blocks the other channels.
// ============================================================================

const {
  sendCustomerOrderEmail,
  sendAdminOrderEmail,
  sendCustomerOrderStatusUpdateEmail,
} = require('./emailService');
const {
  sendCustomerOrderWhatsApp,
  sendAdminOrderWhatsApp,
  sendCustomerOrderStatusUpdateWhatsApp,
  buildCustomerStatusUpdateWhatsAppUrl,
} = require('./whatsappService');

function summarizeResult(settled) {
  if (settled.status === 'fulfilled') {
    const val = settled.value;
    if (val.status === 'sent') return `sent (${val.to})`;
    return `skipped (${val.reason})`;
  }
  return `FAILED (${settled.reason?.message || settled.reason})`;
}

/**
 * Sends order confirmation & alert notifications across all configured
 * channels (Customer Email, Admin Email, Customer WhatsApp, Admin WhatsApp).
 */
async function notifyOrderPlaced(order) {
  if (!order) return null;

  const [customerEmail, adminEmail, customerWhatsApp, adminWhatsApp] = await Promise.allSettled([
    sendCustomerOrderEmail(order),
    sendAdminOrderEmail(order),
    sendCustomerOrderWhatsApp(order),
    sendAdminOrderWhatsApp(order),
  ]);

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  console.log(
    `[Notifications] Order #${shortId} -> ` +
      `customerEmail: ${summarizeResult(customerEmail)} | ` +
      `adminEmail: ${summarizeResult(adminEmail)} | ` +
      `customerWhatsApp: ${summarizeResult(customerWhatsApp)} | ` +
      `adminWhatsApp: ${summarizeResult(adminWhatsApp)}`
  );

  return { customerEmail, adminEmail, customerWhatsApp, adminWhatsApp };
}

/**
 * Fire-and-forget wrapper used by HTTP handlers so checkout responses return
 * immediately without waiting on external SMTP / WhatsApp network calls.
 */
function notifyOrderPlacedInBackground(order) {
  notifyOrderPlaced(order).catch((err) => {
    console.error('[Notifications] Unexpected dispatch error:', err);
  });
}

function formatChannelResult(settled) {
  if (settled.status === 'fulfilled') {
    return settled.value;
  }
  return {
    status: 'failed',
    error: settled.reason?.message || String(settled.reason || 'Unknown error'),
  };
}

/**
 * Sends a status-update notification (Payment & Fulfillment status) to the
 * customer via Email and WhatsApp (when configured), and also returns a
 * ready-to-open manual wa.me link for WhatsApp when the API is not set up yet.
 */
async function notifyOrderStatusUpdated(order, changes = {}) {
  if (!order) return null;

  const [emailSettled, whatsappSettled] = await Promise.allSettled([
    sendCustomerOrderStatusUpdateEmail(order, changes),
    sendCustomerOrderStatusUpdateWhatsApp(order, changes),
  ]);

  const email = formatChannelResult(emailSettled);
  const whatsapp = {
    ...formatChannelResult(whatsappSettled),
    manualUrl: buildCustomerStatusUpdateWhatsAppUrl(order, changes),
  };

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  console.log(
    `[Notifications] Status update for Order #${shortId} ` +
      `(payment=${order.paymentStatus}, fulfillment=${order.orderStatus}) -> ` +
      `customerEmail: ${summarizeResult(emailSettled)} | ` +
      `customerWhatsApp: ${summarizeResult(whatsappSettled)}`
  );

  return { email, whatsapp };
}

module.exports = {
  notifyOrderPlaced,
  notifyOrderPlacedInBackground,
  notifyOrderStatusUpdated,
};
