// ============================================================================
// src/services/emailService.js
//
// Sends HTML + plain-text order emails via SMTP (Nodemailer) to both the
// customer and store admin(s) whenever a new order is placed.
// Works with Gmail App Passwords, Brevo, Resend SMTP, SendGrid, Mailgun, etc.
// ============================================================================

const nodemailer = require('nodemailer');
const {
  STORE_NAME,
  CLIENT_URL,
  EMAIL_ENABLED,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM,
  ADMIN_NOTIFICATION_EMAILS,
} = require('../config/env');

let cachedTransporter = null;

function getTransporter() {
  if (!EMAIL_ENABLED) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });
  }
  return cachedTransporter;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function formatPaymentMethod(method) {
  if (method === 'cod') return 'Cash on Delivery (COD)';
  if (method === 'stripe') return 'Card / Express (Stripe)';
  if (method === 'paypal') return 'PayPal';
  return String(method || 'Unknown');
}

function formatPaymentStatus(order) {
  if (order.paymentMethod === 'cod' && order.paymentStatus === 'pending') {
    return 'Pay on Delivery';
  }
  return String(order.paymentStatus || 'pending').toUpperCase();
}

function formatAddressLines(addr = {}) {
  const lines = [
    addr.fullName,
    addr.line1,
    addr.line2,
    [addr.city, addr.state, addr.postalCode].filter(Boolean).join(', '),
    addr.country,
    addr.phone ? `Phone: ${addr.phone}` : null,
  ];
  return lines.filter(Boolean);
}

function buildItemsHtml(items) {
  return items
    .map((item) => {
      const variant = item.scale
        ? `<div style="color:#9ca3af;font-size:12px;">Variant / Size: ${escapeHtml(item.scale)}</div>`
        : '';
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #2a3540;color:#ffffff;">
            <strong>${escapeHtml(item.name)}</strong>${variant}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #2a3540;color:#d1d5db;text-align:center;">
            ${escapeHtml(item.quantity)}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #2a3540;color:#d1d5db;text-align:right;">
            ${formatMoney(item.price)}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #2a3540;color:#ffffff;font-weight:bold;text-align:right;">
            ${formatMoney(item.lineTotal ?? item.price * item.quantity)}
          </td>
        </tr>`;
    })
    .join('');
}

function buildItemsText(items) {
  return items
    .map((item) => {
      const variant = item.scale ? ` (${item.scale})` : '';
      const lineTotal = item.lineTotal ?? item.price * item.quantity;
      return `- ${item.name}${variant} | Qty: ${item.quantity} x ${formatMoney(item.price)} = ${formatMoney(lineTotal)}`;
    })
    .join('\n');
}

function buildOrderEmailHtml({ order, isAdmin }) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const addressLines = formatAddressLines(order.shippingAddress);
  const actionUrl = isAdmin ? `${CLIENT_URL}/admin` : `${CLIENT_URL}/orders`;
  const actionLabel = isAdmin ? 'Open Admin Dashboard' : 'View My Orders';
  const heading = isAdmin ? `New Order Received (#${shortId})` : `Thank You for Your Order (#${shortId})`;
  const intro = isAdmin
    ? `A new ${formatPaymentMethod(order.paymentMethod)} order has been placed on ${STORE_NAME}. Review the order and customer details below.`
    : `Hi ${customerName}, your order with ${STORE_NAME} is confirmed! ${
        order.paymentMethod === 'cod'
          ? `Please keep <strong>${formatMoney(order.total)}</strong> in cash ready when your order arrives.`
          : 'We are preparing your items for shipment.'
      }`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#0b0c10;font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0c10;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="max-width:640px;width:100%;background-color:#1f2833;border:1px solid #374151;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#ff6b35;padding:20px 24px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;">${escapeHtml(STORE_NAME)}</h1>
              <p style="margin:6px 0 0;color:#fff7ed;font-size:14px;">${escapeHtml(heading)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#e5e7eb;">${intro}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.8;color:#d1d5db;">
                    <div><strong style="color:#ffffff;">Order ID:</strong> #${escapeHtml(shortId)} <span style="color:#9ca3af;">(${escapeHtml(order.id)})</span></div>
                    <div><strong style="color:#ffffff;">Placed At:</strong> ${escapeHtml(formatDate(order.createdAt))}</div>
                    <div><strong style="color:#ffffff;">Payment Method:</strong> ${escapeHtml(formatPaymentMethod(order.paymentMethod))}</div>
                    <div><strong style="color:#ffffff;">Payment Status:</strong> <span style="color:#ff6b35;font-weight:bold;">${escapeHtml(formatPaymentStatus(order))}</span></div>
                    <div><strong style="color:#ffffff;">Order Status:</strong> ${escapeHtml(String(order.orderStatus || 'processing').toUpperCase())}</div>
                  </td>
                </tr>
              </table>

              ${
                isAdmin
                  ? `<div style="background-color:#0b0c10;border:1px solid #ff6b35;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.8;color:#d1d5db;">
                      <div style="color:#ff6b35;font-weight:bold;margin-bottom:4px;">CUSTOMER DETAILS</div>
                      <div><strong style="color:#ffffff;">Name:</strong> ${escapeHtml(customerName)}</div>
                      <div><strong style="color:#ffffff;">Email:</strong> ${escapeHtml(order.customer?.email || 'N/A')}</div>
                      <div><strong style="color:#ffffff;">Shipping Phone:</strong> ${escapeHtml(order.shippingAddress?.phone || order.customer?.phone || 'N/A')}</div>
                    </div>`
                  : ''
              }

              <h2 style="margin:0 0 10px;font-size:16px;color:#ffffff;">Items Ordered</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;margin-bottom:20px;font-size:13px;">
                <thead>
                  <tr style="background-color:#111827;color:#9ca3af;text-align:left;">
                    <th style="padding:10px 12px;">Product</th>
                    <th style="padding:10px 12px;text-align:center;">Qty</th>
                    <th style="padding:10px 12px;text-align:right;">Price</th>
                    <th style="padding:10px 12px;text-align:right;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${buildItemsHtml(order.items || [])}
                </tbody>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;margin-bottom:20px;">
                <tr>
                  <td style="padding:4px 0;color:#9ca3af;">Subtotal</td>
                  <td style="padding:4px 0;color:#ffffff;text-align:right;">${formatMoney(order.subtotal)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#9ca3af;">Shipping</td>
                  <td style="padding:4px 0;color:#ffffff;text-align:right;">${
                    Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)
                  }</td>
                </tr>
                ${
                  Number(order.tax) > 0
                    ? `<tr>
                        <td style="padding:4px 0;color:#9ca3af;">Tax</td>
                        <td style="padding:4px 0;color:#ffffff;text-align:right;">${formatMoney(order.tax)}</td>
                      </tr>`
                    : ''
                }
                <tr>
                  <td style="padding:10px 0 0;border-top:1px solid #374151;color:#ffffff;font-weight:bold;font-size:16px;">
                    ${order.paymentMethod === 'cod' ? 'Total (Cash Due on Delivery)' : 'Total'}
                  </td>
                  <td style="padding:10px 0 0;border-top:1px solid #374151;color:#ff6b35;font-weight:bold;font-size:18px;text-align:right;">
                    ${formatMoney(order.total)}
                  </td>
                </tr>
              </table>

              <h2 style="margin:0 0 8px;font-size:16px;color:#ffffff;">Shipping Address</h2>
              <div style="background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;padding:12px 16px;font-size:13px;line-height:1.7;color:#d1d5db;margin-bottom:24px;">
                ${addressLines.map((line) => `<div>${escapeHtml(line)}</div>`).join('')}
              </div>

              <div style="text-align:center;">
                <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background-color:#ff6b35;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;font-size:14px;">
                  ${escapeHtml(actionLabel)}
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:#111827;text-align:center;font-size:12px;color:#9ca3af;">
              &copy; ${new Date().getFullYear()} ${escapeHtml(STORE_NAME)}. Automated order notification.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOrderEmailText({ order, isAdmin }) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const addressBlock = formatAddressLines(order.shippingAddress).join('\n');

  const lines = [
    `${STORE_NAME} — ${isAdmin ? 'NEW ORDER RECEIVED' : 'ORDER CONFIRMATION'}`,
    `Order ID: #${shortId} (${order.id})`,
    `Date: ${formatDate(order.createdAt)}`,
    `Payment Method: ${formatPaymentMethod(order.paymentMethod)}`,
    `Payment Status: ${formatPaymentStatus(order)}`,
    `Order Status: ${String(order.orderStatus || 'processing').toUpperCase()}`,
    '',
  ];

  if (isAdmin) {
    lines.push(
      'Customer Details:',
      `Name: ${customerName}`,
      `Email: ${order.customer?.email || 'N/A'}`,
      `Phone: ${order.shippingAddress?.phone || order.customer?.phone || 'N/A'}`,
      ''
    );
  }

  lines.push(
    'Items Ordered:',
    buildItemsText(order.items || []),
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    `Shipping: ${Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)}`,
    ...(Number(order.tax) > 0 ? [`Tax: ${formatMoney(order.tax)}`] : []),
    `${order.paymentMethod === 'cod' ? 'Total (Pay on Delivery)' : 'Total'}: ${formatMoney(order.total)}`,
    '',
    'Shipping Address:',
    addressBlock,
    '',
    isAdmin ? `Admin Dashboard: ${CLIENT_URL}/admin` : `Track your order: ${CLIENT_URL}/orders`
  );

  return lines.join('\n');
}

async function sendCustomerOrderEmail(order) {
  const transporter = getTransporter();
  if (!transporter) return { status: 'skipped', reason: 'SMTP not configured' };

  const recipient = order.customer?.email;
  if (!recipient) return { status: 'skipped', reason: 'Customer email missing' };

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: recipient,
    subject: `Order Confirmed #${shortId} — ${STORE_NAME}`,
    text: buildOrderEmailText({ order, isAdmin: false }),
    html: buildOrderEmailHtml({ order, isAdmin: false }),
  });

  return { status: 'sent', to: recipient };
}

async function sendAdminOrderEmail(order) {
  const transporter = getTransporter();
  if (!transporter) return { status: 'skipped', reason: 'SMTP not configured' };

  if (ADMIN_NOTIFICATION_EMAILS.length === 0) {
    return { status: 'skipped', reason: 'ADMIN_NOTIFICATION_EMAIL not set' };
  }

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';

  await transporter.sendMail({
    from: EMAIL_FROM,
    to: ADMIN_NOTIFICATION_EMAILS.join(', '),
    subject: `New ${order.paymentMethod === 'cod' ? 'COD ' : ''}Order #${shortId} (${formatMoney(order.total)}) — ${customerName}`,
    text: buildOrderEmailText({ order, isAdmin: true }),
    html: buildOrderEmailHtml({ order, isAdmin: true }),
  });

  return { status: 'sent', to: ADMIN_NOTIFICATION_EMAILS.join(', ') };
}

function getStatusColor(status) {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
    case 'delivered':
      return '#22c55e';
    case 'shipped':
      return '#38bdf8';
    case 'cancelled':
    case 'failed':
      return '#ef4444';
    case 'refunded':
      return '#eab308';
    default:
      return '#ff6b35';
  }
}

function getStatusUpdateCopy(order, customerName) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const orderStatus = String(order.orderStatus || 'processing').toLowerCase();
  const paymentStatus = String(order.paymentStatus || 'pending').toLowerCase();

  if (orderStatus === 'delivered' && paymentStatus === 'paid') {
    return {
      subject: `Order Delivered & Payment Confirmed #${shortId} — ${STORE_NAME}`,
      heading: `Order Delivered & Paid (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, great news! Your order <strong>#${escapeHtml(shortId)}</strong> has been marked as <strong style="color:#22c55e;">Delivered</strong> and your payment of <strong>${formatMoney(order.total)}</strong> has been confirmed as <strong style="color:#22c55e;">Paid</strong>. Thank you for shopping with ${escapeHtml(STORE_NAME)}!`,
      introText: `Hi ${customerName}, great news! Your order #${shortId} has been marked as Delivered and your payment of ${formatMoney(order.total)} has been confirmed as Paid. Thank you for shopping with ${STORE_NAME}!`,
    };
  }

  if (orderStatus === 'delivered') {
    return {
      subject: `Order Delivered #${shortId} — ${STORE_NAME}`,
      heading: `Your Order Has Been Delivered (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(shortId)}</strong> has been marked as <strong style="color:#22c55e;">Delivered</strong>. We hope you love your items from ${escapeHtml(STORE_NAME)}!`,
      introText: `Hi ${customerName}, your order #${shortId} has been marked as Delivered. We hope you love your items from ${STORE_NAME}!`,
    };
  }

  if (orderStatus === 'shipped') {
    return {
      subject: `Order Shipped #${shortId} — ${STORE_NAME}`,
      heading: `Your Order Is On The Way (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(shortId)}</strong> has been <strong style="color:#38bdf8;">Shipped</strong> and is on its way to you.`,
      introText: `Hi ${customerName}, your order #${shortId} has been Shipped and is on its way to you.`,
    };
  }

  if (orderStatus === 'cancelled') {
    return {
      subject: `Order Cancelled #${shortId} — ${STORE_NAME}`,
      heading: `Order Cancelled (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(shortId)}</strong> has been marked as <strong style="color:#ef4444;">Cancelled</strong>. If you have any questions, please contact our support team.`,
      introText: `Hi ${customerName}, your order #${shortId} has been marked as Cancelled. If you have any questions, please contact our support team.`,
    };
  }

  if (paymentStatus === 'paid') {
    return {
      subject: `Payment Confirmed #${shortId} — ${STORE_NAME}`,
      heading: `Payment Confirmed (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, we have confirmed your payment of <strong>${formatMoney(order.total)}</strong> for order <strong>#${escapeHtml(shortId)}</strong>.`,
      introText: `Hi ${customerName}, we have confirmed your payment of ${formatMoney(order.total)} for order #${shortId}.`,
    };
  }

  if (paymentStatus === 'refunded') {
    return {
      subject: `Payment Refunded #${shortId} — ${STORE_NAME}`,
      heading: `Payment Refunded (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, your payment for order <strong>#${escapeHtml(shortId)}</strong> has been updated to <strong style="color:#eab308;">Refunded</strong>.`,
      introText: `Hi ${customerName}, your payment for order #${shortId} has been updated to Refunded.`,
    };
  }

  if (paymentStatus === 'failed') {
    return {
      subject: `Payment Issue on Order #${shortId} — ${STORE_NAME}`,
      heading: `Payment Update (#${shortId})`,
      introHtml: `Hi ${escapeHtml(customerName)}, there was an update regarding the payment for your order <strong>#${escapeHtml(shortId)}</strong> (status: <strong style="color:#ef4444;">Failed</strong>). Please contact us if you need help completing your order.`,
      introText: `Hi ${customerName}, there was an update regarding the payment for your order #${shortId} (status: Failed). Please contact us if you need help completing your order.`,
    };
  }

  return {
    subject: `Order Status Update #${shortId} — ${STORE_NAME}`,
    heading: `Order Status Updated (#${shortId})`,
    introHtml: `Hi ${escapeHtml(customerName)}, here is the latest status update for your order <strong>#${escapeHtml(shortId)}</strong> with ${escapeHtml(STORE_NAME)}.`,
    introText: `Hi ${customerName}, here is the latest status update for your order #${shortId} with ${STORE_NAME}.`,
  };
}

function buildStatusTransitionHtml(previousStatus, currentStatus) {
  const curr = String(currentStatus || '').toUpperCase();
  const prev = previousStatus ? String(previousStatus).toUpperCase() : '';
  const color = getStatusColor(currentStatus);

  if (prev && prev !== curr) {
    return `<span style="color:#9ca3af;text-decoration:line-through;">${escapeHtml(prev)}</span> <span style="color:#9ca3af;">&rarr;</span> <span style="color:${color};font-weight:bold;">${escapeHtml(curr)}</span>`;
  }
  return `<span style="color:${color};font-weight:bold;">${escapeHtml(curr)}</span>`;
}

function buildStatusTransitionText(previousStatus, currentStatus) {
  const curr = String(currentStatus || '').toUpperCase();
  const prev = previousStatus ? String(previousStatus).toUpperCase() : '';
  return prev && prev !== curr ? `${prev} -> ${curr}` : curr;
}

function buildOrderStatusUpdateEmailHtml(order, changes = {}) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const addressLines = formatAddressLines(order.shippingAddress);
  const copy = getStatusUpdateCopy(order, customerName);
  const note = typeof changes.note === 'string' ? changes.note.trim() : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#0b0c10;font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0c10;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="max-width:640px;width:100%;background-color:#1f2833;border:1px solid #374151;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#ff6b35;padding:20px 24px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;">${escapeHtml(STORE_NAME)}</h1>
              <p style="margin:6px 0 0;color:#fff7ed;font-size:14px;">${escapeHtml(copy.heading)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#e5e7eb;">${copy.introHtml}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.9;color:#d1d5db;">
                    <div><strong style="color:#ffffff;">Order ID:</strong> #${escapeHtml(shortId)} <span style="color:#9ca3af;">(${escapeHtml(order.id)})</span></div>
                    <div><strong style="color:#ffffff;">Updated At:</strong> ${escapeHtml(formatDate(order.updatedAt || Date.now()))}</div>
                    <div><strong style="color:#ffffff;">Payment Method:</strong> ${escapeHtml(formatPaymentMethod(order.paymentMethod))}</div>
                    <div><strong style="color:#ffffff;">Payment Status:</strong> ${buildStatusTransitionHtml(changes.previousPaymentStatus, order.paymentStatus)}</div>
                    <div><strong style="color:#ffffff;">Fulfillment Status:</strong> ${buildStatusTransitionHtml(changes.previousOrderStatus, order.orderStatus)}</div>
                  </td>
                </tr>
              </table>

              ${
                note
                  ? `<div style="background-color:#0b0c10;border-left:3px solid #ff6b35;border-radius:6px;padding:12px 16px;margin-bottom:20px;font-size:13px;line-height:1.6;color:#e5e7eb;">
                      <div style="color:#ff6b35;font-weight:bold;margin-bottom:4px;">NOTE FROM OUR TEAM</div>
                      <div>${escapeHtml(note)}</div>
                    </div>`
                  : ''
              }

              <h2 style="margin:0 0 10px;font-size:16px;color:#ffffff;">Order Items</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;margin-bottom:20px;font-size:13px;">
                <thead>
                  <tr style="background-color:#111827;color:#9ca3af;text-align:left;">
                    <th style="padding:10px 12px;">Product</th>
                    <th style="padding:10px 12px;text-align:center;">Qty</th>
                    <th style="padding:10px 12px;text-align:right;">Price</th>
                    <th style="padding:10px 12px;text-align:right;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${buildItemsHtml(order.items || [])}
                </tbody>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;margin-bottom:20px;">
                <tr>
                  <td style="padding:4px 0;color:#9ca3af;">Subtotal</td>
                  <td style="padding:4px 0;color:#ffffff;text-align:right;">${formatMoney(order.subtotal)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#9ca3af;">Shipping</td>
                  <td style="padding:4px 0;color:#ffffff;text-align:right;">${
                    Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)
                  }</td>
                </tr>
                ${
                  Number(order.tax) > 0
                    ? `<tr>
                        <td style="padding:4px 0;color:#9ca3af;">Tax</td>
                        <td style="padding:4px 0;color:#ffffff;text-align:right;">${formatMoney(order.tax)}</td>
                      </tr>`
                    : ''
                }
                <tr>
                  <td style="padding:10px 0 0;border-top:1px solid #374151;color:#ffffff;font-weight:bold;font-size:16px;">Total</td>
                  <td style="padding:10px 0 0;border-top:1px solid #374151;color:#ff6b35;font-weight:bold;font-size:18px;text-align:right;">
                    ${formatMoney(order.total)}
                  </td>
                </tr>
              </table>

              <h2 style="margin:0 0 8px;font-size:16px;color:#ffffff;">Shipping Address</h2>
              <div style="background-color:#0b0c10;border:1px solid #2a3540;border-radius:8px;padding:12px 16px;font-size:13px;line-height:1.7;color:#d1d5db;margin-bottom:24px;">
                ${addressLines.map((line) => `<div>${escapeHtml(line)}</div>`).join('')}
              </div>

              <div style="text-align:center;">
                <a href="${escapeHtml(`${CLIENT_URL}/orders`)}" style="display:inline-block;background-color:#ff6b35;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;font-size:14px;">
                  View My Orders
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:#111827;text-align:center;font-size:12px;color:#9ca3af;">
              &copy; ${new Date().getFullYear()} ${escapeHtml(STORE_NAME)}. Order status notification.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOrderStatusUpdateEmailText(order, changes = {}) {
  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const copy = getStatusUpdateCopy(order, customerName);
  const addressBlock = formatAddressLines(order.shippingAddress).join('\n');
  const note = typeof changes.note === 'string' ? changes.note.trim() : '';

  const lines = [
    `${STORE_NAME} — ${copy.heading.toUpperCase()}`,
    '',
    copy.introText,
    '',
    `Order ID: #${shortId} (${order.id})`,
    `Updated At: ${formatDate(order.updatedAt || Date.now())}`,
    `Payment Method: ${formatPaymentMethod(order.paymentMethod)}`,
    `Payment Status: ${buildStatusTransitionText(changes.previousPaymentStatus, order.paymentStatus)}`,
    `Fulfillment Status: ${buildStatusTransitionText(changes.previousOrderStatus, order.orderStatus)}`,
    ...(note ? ['', `Note from our team: ${note}`] : []),
    '',
    'Order Items:',
    buildItemsText(order.items || []),
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    `Shipping: ${Number(order.shipping) === 0 ? 'FREE' : formatMoney(order.shipping)}`,
    ...(Number(order.tax) > 0 ? [`Tax: ${formatMoney(order.tax)}`] : []),
    `Total: ${formatMoney(order.total)}`,
    '',
    'Shipping Address:',
    addressBlock,
    '',
    `View your orders: ${CLIENT_URL}/orders`,
  ];

  return lines.join('\n');
}

async function sendCustomerOrderStatusUpdateEmail(order, changes = {}) {
  const transporter = getTransporter();
  if (!transporter) return { status: 'skipped', reason: 'SMTP not configured' };

  const recipient = order.customer?.email;
  if (!recipient) return { status: 'skipped', reason: 'Customer email missing' };

  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : order.shippingAddress?.fullName || 'Customer';
  const copy = getStatusUpdateCopy(order, customerName);

  await transporter.sendMail({
    from: EMAIL_FROM,
    to: recipient,
    subject: copy.subject,
    text: buildOrderStatusUpdateEmailText(order, changes),
    html: buildOrderStatusUpdateEmailHtml(order, changes),
  });

  return { status: 'sent', to: recipient };
}

module.exports = {
  sendCustomerOrderEmail,
  sendAdminOrderEmail,
  sendCustomerOrderStatusUpdateEmail,
};
