import { Search, Heart, ShoppingCart, User } from "lucide-react";
import { Link } from "react-router";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-[#0B0C10] border-b border-white/10 backdrop-blur-lg">
      <div className="max-w-[1400px] mx-auto px-6 py-4">
        <div className="flex items-center justify-between gap-8">
          {/* Logo */}
          <Link to="/" className="shrink-0">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              ANIME<span className="text-[#FF6B35]">STORE</span>
            </h1>
          </Link>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#C5C6C7]" />
              <input
                type="text"
                placeholder="Search by anime, character, or item"
                className="w-full bg-[#1F2833] border border-white/10 rounded-lg py-3 pl-12 pr-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden xl:flex items-center gap-8">
            <Link to="/" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              New Arrivals
            </Link>
            <Link to="/" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Pre-Orders
            </Link>
            <Link to="/" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Apparel
            </Link>
            <Link to="/" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Figures
            </Link>
            <Link to="/" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Shows
            </Link>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-4 shrink-0">
            <button className="p-2 rounded-lg hover:bg-[#1F2833] transition-colors">
              <User className="w-6 h-6 text-white" />
            </button>
            <button className="relative p-2 rounded-lg hover:bg-[#1F2833] transition-colors">
              <Heart className="w-6 h-6 text-white" />
              <span className="absolute top-0 right-0 bg-[#FF6B35] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                3
              </span>
            </button>
            <button className="relative p-2 rounded-lg hover:bg-[#1F2833] transition-colors">
              <ShoppingCart className="w-6 h-6 text-white" />
              <span className="absolute top-0 right-0 bg-[#FF6B35] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                2
              </span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
