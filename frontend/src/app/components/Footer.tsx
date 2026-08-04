import { Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#0B0C10] border-t border-white/10 mt-20">
      <div className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Support */}
          <div>
            <h3 className="font-bold text-white mb-4">Support</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Contact Us</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">FAQ</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Shipping Info</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Returns & Exchanges</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Track Order</a></li>
            </ul>
          </div>

          {/* Corporate */}
          <div>
            <h3 className="font-bold text-white mb-4">Corporate</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">About Us</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Careers</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Press</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Privacy Policy</a></li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="font-bold text-white mb-4">Follow Us</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Instagram</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Twitter</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Facebook</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">TikTok</a></li>
              <li><a href="#" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors">Discord</a></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="font-bold text-white mb-4">Join the Guild</h3>
            <p className="text-[#C5C6C7] mb-4">Get exclusive drops and early access</p>
            <div className="relative">
              <input
                type="email"
                placeholder="Enter your email"
                className="w-full bg-[#1F2833] border-2 border-[#FF6B35] rounded-lg py-3 px-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              />
              <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#FF6B35] p-2 rounded-md hover:bg-[#FF8555] transition-colors">
                <Mail className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 text-center text-[#C5C6C7]">
          <p>&copy; 2026 True Warrior Merch. All rights reserved. All anime characters and series are property of their respective owners.</p>
        </div>
      </div>
    </footer>
  );
}
