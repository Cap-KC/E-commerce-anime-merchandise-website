// ============================================================================
// src/app/components/Navbar.tsx
//
// The search box here is "debounced": instead of calling the backend on
// every single keystroke (which would fire dozens of requests while
// someone is still typing), we wait until the user pauses typing for
// 300ms before actually calling the search API. This keeps the UI snappy
// without hammering the server.
// ============================================================================

import { useEffect, useRef, useState } from "react";
<<<<<<< HEAD
import { Search, ShoppingCart, User, LogOut, Package, LayoutDashboard } from "lucide-react";
=======
import { Search, ShoppingCart, User, LogOut, Package } from "lucide-react";
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
import { Link, useNavigate } from "react-router";
import { api } from "../../lib/api";
import type { Product } from "../../lib/types";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const SEARCH_DEBOUNCE_MS = 300;

export function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Holds the pending "wait and then search" timer so we can cancel it if
  // the user keeps typing before it fires.
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Close the results dropdown when clicking anywhere outside of it.
    function handleClickOutside(event: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSearchInput(value: string) {
    setQuery(value);

    // Cancel any search that was about to fire, and schedule a new one.
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (!value.trim()) {
      setResults([]);
      setIsSearchOpen(false);
      return;
    }

    debounceTimer.current = setTimeout(async () => {
      try {
        const data = await api.get<{ products: Product[] }>(`/products/search?q=${encodeURIComponent(value)}`);
        setResults(data.products.slice(0, 6)); // only show a handful in the dropdown
        setIsSearchOpen(true);
      } catch {
        // A failed search shouldn't break the page - just show no results.
        setResults([]);
      }
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    setIsSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  }

  function handleLogout() {
    logout();
    setIsUserMenuOpen(false);
    navigate("/");
  }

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
          <div className="flex-1 max-w-2xl relative" ref={searchBoxRef}>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#C5C6C7]" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearchInput(e.target.value)}
                onFocus={() => query.trim() && setIsSearchOpen(true)}
                placeholder="Search by anime, character, or item"
                className="w-full bg-[#1F2833] border border-white/10 rounded-lg py-3 pl-12 pr-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent transition-all"
              />
            </form>

            {/* Live search results dropdown */}
            {isSearchOpen && results.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[#1F2833] border border-white/10 rounded-lg shadow-xl overflow-hidden">
                {results.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.id}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors"
                  >
                    <img src={product.images[0]} alt={product.name} className="w-10 h-12 object-cover rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{product.name}</p>
                      <p className="text-[#C5C6C7] text-xs">{product.series}</p>
                    </div>
                    <span className="text-[#FF6B35] font-bold text-sm">${product.price.toFixed(2)}</span>
                  </Link>
                ))}
                <button
                  onClick={handleSearchSubmit}
                  className="w-full text-center py-2 text-sm text-[#FF6B35] hover:bg-white/5 transition-colors border-t border-white/10"
                >
                  See all results for "{query}"
                </button>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <div className="hidden xl:flex items-center gap-8">
            <Link to="/search?category=Figures" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Figures
            </Link>
            <Link to="/search?category=Apparel" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Apparel
            </Link>
            <Link to="/search?category=Accessories" className="text-[#C5C6C7] hover:text-[#FF6B35] transition-colors whitespace-nowrap">
              Accessories
            </Link>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-4 shrink-0 relative">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen((open) => !open)}
                  className="p-2 rounded-lg hover:bg-[#1F2833] transition-colors"
                >
                  <User className="w-6 h-6 text-white" />
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-[#1F2833] border border-white/10 rounded-lg shadow-xl overflow-hidden">
                    <p className="px-4 py-3 text-sm text-white border-b border-white/10 truncate">
                      Hi, {user.firstName}
                    </p>
                    <Link
                      to="/orders"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-[#C5C6C7] hover:bg-white/5 transition-colors"
                    >
                      <Package className="w-4 h-4" /> My Orders
                    </Link>
<<<<<<< HEAD
                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3 text-sm text-[#C5C6C7] hover:bg-white/5 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                      </Link>
                    )}
=======
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm text-[#C5C6C7] hover:bg-white/5 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="p-2 rounded-lg hover:bg-[#1F2833] transition-colors">
                <User className="w-6 h-6 text-white" />
              </Link>
            )}

            <Link to="/cart" className="relative p-2 rounded-lg hover:bg-[#1F2833] transition-colors">
              <ShoppingCart className="w-6 h-6 text-white" />
              {cart.itemCount > 0 && (
                <span className="absolute top-0 right-0 bg-[#FF6B35] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
