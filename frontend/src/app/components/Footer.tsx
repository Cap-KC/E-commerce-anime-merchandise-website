import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { REGEX } from "../../lib/validation";

export function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState("");

  function handleSubscribe(event: FormEvent) {
    event.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!REGEX.EMAIL.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success("Subscribed! You'll be notified about upcoming drops.");
    setNewsletterEmail("");
  }

  return (
    <footer className="bg-[#0B0C10] border-t border-white/10 mt-20">
      <div className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Support */}
          <div>
            <h3 className="font-bold text-white mb-4">Support</h3>
            <ul className="space-y-2">
              <li><Link to="/info/contact" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Contact Us</Link></li>
              <li><Link to="/info/faq" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">FAQ</Link></li>
              <li><Link to="/info/shipping" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Shipping Info</Link></li>
              <li><Link to="/info/returns" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Returns &amp; Exchanges</Link></li>
              <li><Link to="/orders" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Track Order</Link></li>
            </ul>
          </div>

          {/* Corporate */}
          <div>
            <h3 className="font-bold text-white mb-4">Company &amp; Legal</h3>
            <ul className="space-y-2">
              <li><Link to="/info/about" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">About Us</Link></li>
              <li><Link to="/products" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Shop Catalog</Link></li>
              <li><Link to="/info/terms" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Terms of Service</Link></li>
              <li><Link to="/info/privacy" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="font-bold text-white mb-4">Follow Us</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://instagram.com/true_warrior_merch"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors"
                >
                  X / Twitter
                </a>
              </li>
              <li>
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors"
                >
                  TikTok
                </a>
              </li>
              <li>
                <a
                  href="https://discord.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors"
                >
                  Discord
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="font-bold text-white mb-4">Join the Guild</h3>
            <p className="text-[#C5C6C7] mb-4">Get exclusive drops and early access</p>
            <form onSubmit={handleSubscribe} className="relative">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address for newsletter"
                className="w-full bg-[#1F2833] border-2 border-[#FF6B35] rounded-lg py-3 pl-4 pr-14 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#FF6B35] p-2 rounded-md hover:bg-[#FF8555] transition-colors"
              >
                <Mail className="w-5 h-5 text-white" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 text-center text-[#C5C6C7]">
          <p>&copy; {new Date().getFullYear()} True Warrior Merch. All rights reserved. All anime characters and series are property of their respective owners.</p>
        </div>
      </div>
    </footer>
  );
}
