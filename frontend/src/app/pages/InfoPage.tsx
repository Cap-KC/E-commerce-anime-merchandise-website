// ============================================================================
// src/app/pages/InfoPage.tsx
//
// Store information & legal policy pages referenced from the Footer so every
// customer-facing link resolves to a real page.
// ============================================================================

import { Link, useParams } from "react-router";

interface PageContent {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
}

const INFO_PAGES: Record<string, PageContent> = {
  shipping: {
    title: "Shipping Information",
    subtitle: "Fast, tracked shipping with free standard delivery on qualifying orders.",
    sections: [
      {
        heading: "Shipping Rates",
        body: "Orders of $75 or more qualify for free standard shipping. Orders under $75 ship for a flat $9.99 rate. Cash on Delivery (COD) is available at checkout for eligible orders.",
      },
      {
        heading: "Processing & Delivery Times",
        body: "In-stock orders are processed within 1–3 business days. Pre-order items ship as soon as stock arrives from our suppliers. You can track your order status anytime from your Orders page.",
      },
    ],
  },
  returns: {
    title: "Returns & Exchanges",
    subtitle: "30-day return policy for unopened items in original packaging.",
    sections: [
      {
        heading: "Eligibility",
        body: "Unopened figures, apparel, and accessories may be returned within 30 days of delivery in their original, undamaged packaging with all tags and accessories included.",
      },
      {
        heading: "Damaged or Defective Items",
        body: "If your item arrives damaged in transit, contact our support team within 7 days of delivery with photos of the packaging and product so we can arrange a replacement or refund.",
      },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    subtitle: "Answers to common questions about ordering, payments, and delivery.",
    sections: [
      {
        heading: "What payment methods do you accept?",
        body: "We currently accept Cash on Delivery (COD) on all eligible orders. Online card and PayPal payments will be enabled soon.",
      },
      {
        heading: "How does Cash on Delivery work?",
        body: "Select Cash on Delivery at checkout and enter a reachable phone number and accurate delivery address. Pay the courier in cash when your package arrives.",
      },
      {
        heading: "How do I track my order?",
        body: "Sign in to your account and open 'My Orders' from the user menu in the navigation bar to see real-time fulfillment and payment status.",
      },
    ],
  },
  contact: {
    title: "Contact Us",
    subtitle: "Have a question about an order or product? We're here to help.",
    sections: [
      {
        heading: "Customer Support",
        body: "Reach out via email at support@truewarriormerch.com or message us on Instagram @true_warrior_merch. Please include your 8-character Order ID for faster assistance.",
      },
      {
        heading: "Support Hours",
        body: "Monday – Friday, 9:00 AM – 6:00 PM. We respond to most inquiries within 1 business day.",
      },
    ],
  },
  about: {
    title: "About True Warrior Merch",
    subtitle: "Built by anime fans for collectors and enthusiasts.",
    sections: [
      {
        heading: "Our Mission",
        body: "True Warrior Merch curates scale figures, apparel, and everyday accessories inspired by the anime series fans love most, with transparent pricing and dependable delivery.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How we collect, use, and protect your personal information.",
    sections: [
      {
        heading: "Information We Collect",
        body: "We collect only the information needed to create your account and fulfill your orders: your name, email address, shipping address, phone number, and order history.",
      },
      {
        heading: "Payment Security",
        body: "Card and PayPal payments are processed directly by Stripe and PayPal. True Warrior Merch never stores raw credit card numbers or CVV codes on our servers.",
      },
      {
        heading: "Your Rights",
        body: "You may request access to, correction of, or deletion of your account data at any time by contacting our support team.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    subtitle: "Please review these terms before placing an order.",
    sections: [
      {
        heading: "Orders & Inventory",
        body: "All orders are subject to product availability. We reserve the right to cancel and refund any order if stock becomes unavailable or if fraudulent activity is detected.",
      },
      {
        heading: "Cash on Delivery Orders",
        body: "By placing a Cash on Delivery order, you agree to be available at the provided address and phone number to accept and pay for the delivery.",
      },
      {
        heading: "Intellectual Property",
        body: "All anime titles, characters, and trademarks belong to their respective copyright holders.",
      },
    ],
  },
};

export function InfoPage() {
  const { slug } = useParams<{ slug: string }>();
  const page = slug ? INFO_PAGES[slug] : undefined;

  if (!page) {
    return (
      <div className="bg-[#0B0C10] min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-bold text-white mb-3">Page Not Found</h1>
        <Link to="/" className="text-[#FF6B35] hover:text-[#FF8555] font-bold">
          ← Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-14">
      <div className="max-w-[820px] mx-auto">
        <h1 className="text-4xl font-bold text-white mb-3">{page.title}</h1>
        <p className="text-[#C5C6C7] text-lg mb-10">{page.subtitle}</p>

        <div className="space-y-6">
          {page.sections.map((section) => (
            <div key={section.heading} className="bg-[#1F2833] border border-white/10 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-2">{section.heading}</h2>
              <p className="text-[#C5C6C7] leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link to="/products" className="text-[#FF6B35] hover:text-[#FF8555] font-bold">
            ← Browse All Products
          </Link>
        </div>
      </div>
    </div>
  );
}
