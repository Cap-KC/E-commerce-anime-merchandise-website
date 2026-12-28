// ============================================================================
// src/scripts/testNotifications.js
//
// Run with: npm run test:notifications
// Sends a sample COD order notification through Email and WhatsApp so you can
// verify your SMTP and WhatsApp credentials before going live.
// ============================================================================

require('dotenv').config();
const { notifyOrderPlaced } = require('../services/notificationService');
const {
  EMAIL_ENABLED,
  WHATSAPP_ENABLED,
  WHATSAPP_PROVIDER,
  ADMIN_NOTIFICATION_EMAILS,
  ADMIN_WHATSAPP_NUMBERS,
} = require('../config/env');

async function main() {
  const testCustomerEmail = process.env.TEST_CUSTOMER_EMAIL || ADMIN_NOTIFICATION_EMAILS[0] || '';
  const testCustomerPhone = process.env.TEST_CUSTOMER_PHONE || ADMIN_WHATSAPP_NUMBERS[0] || '';

  console.log('--- Notification Configuration Check ---');
  console.log('Email enabled:       ', EMAIL_ENABLED);
  console.log('Admin email(s):      ', ADMIN_NOTIFICATION_EMAILS.join(', ') || '(not set)');
  console.log('WhatsApp enabled:    ', WHATSAPP_ENABLED, `(${WHATSAPP_PROVIDER})`);
  console.log('Admin WhatsApp(s):   ', ADMIN_WHATSAPP_NUMBERS.join(', ') || '(not set)');
  console.log('Test customer email: ', testCustomerEmail || '(not set)');
  console.log('Test customer phone: ', testCustomerPhone || '(not set)');
  console.log('----------------------------------------\n');

  const sampleOrder = {
    id: 'test-ord-12345678',
    userId: 'test-user',
    customer: {
      id: 'test-user',
      firstName: 'Test',
      lastName: 'Customer',
      email: testCustomerEmail,
      phone: testCustomerPhone,
    },
    items: [
      {
        productId: 'prod-1',
        name: 'Gojo Satoru 1/7 Scale Figure',
        scale: '1/7 Scale',
        price: 89.99,
        quantity: 1,
        lineTotal: 89.99,
      },
      {
        productId: 'prod-2',
        name: 'Akatsuki Cloud Oversized Hoodie',
        scale: 'Large',
        price: 49.99,
        quantity: 2,
        lineTotal: 99.98,
      },
    ],
    shippingAddress: {
      fullName: 'Test Customer',
      line1: '123 Galle Road',
      city: 'Colombo',
      postalCode: '00300',
      country: 'Sri Lanka',
      phone: testCustomerPhone,
    },
    subtotal: 189.97,
    shipping: 0,
    tax: 0,
    total: 189.97,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    orderStatus: 'processing',
    createdAt: new Date().toISOString(),
  };

  await notifyOrderPlaced(sampleOrder);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
