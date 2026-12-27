// ============================================================================
// src/app/pages/HomePage.tsx
// ============================================================================

import { Star, Plus, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "../../lib/api";
import type { Product } from "../../lib/types";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

// 1. Import Swiper React components and modules
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";

// 2. Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";

interface AnimeCategory {
  id: number | string;
  name: string;
  image: string;
}

const defaultAnimeCategories: AnimeCategory[] = [
  { id: 1, name: "Chainsaw Man", image: "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?w=400&h=400&fit=crop" },
  { id: 2, name: "Jujutsu Kaisen", image: "https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=400&h=400&fit=crop" },
  { id: 3, name: "Demon Slayer", image: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&h=400&fit=crop" },
  { id: 4, name: "Attack on Titan", image: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&h=400&fit=crop" },
  { id: 5, name: "My Hero Academia", image: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=400&h=400&fit=crop" },
  { id: 6, name: "Spy x Family", image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=400&fit=crop" },
];

const communityImages = [
  "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&h=400&fit=crop",
];

export function HomePage() {
  const { addToCart } = useCart();
  const { user } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [animeCategories, setAnimeCategories] = useState<AnimeCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [countdown, setCountdown] = useState("");

  useEffect(() => {
    function formatRemaining() {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
      const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
      const s = String(diffSec % 60).padStart(2, "0");
      return `${h}:${m}:${s}`;
    }
    setCountdown(formatRemaining());
    const interval = setInterval(() => setCountdown(formatRemaining()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Fetch top-rated featured products
    api
      .get<{ products: Product[] }>("/products?sort=rating")
      .then((data: any) => {
        const productList = data?.products || data?.data?.products || [];
        setProducts(productList.slice(0, 8));
      })
      .catch(() => toast.error("Could not load products. Is the backend running?"))
      .finally(() => setIsLoading(false));

    // Fetch trending anime categories from backend
    api
      .get<{ animeCategories?: AnimeCategory[] } | AnimeCategory[]>("/products/trending-anime")
      .then((res: any) => {
        const list = res?.animeCategories || res?.data?.animeCategories || res || [];
        if (Array.isArray(list) && list.length > 0) {
          setAnimeCategories(list);
        } else {
          setAnimeCategories(defaultAnimeCategories);
        }
      })
      .catch(() => {
        setAnimeCategories(defaultAnimeCategories);
      });
  }, []);

  async function handleAddToCart(event: React.MouseEvent, product: Product) {
    event.preventDefault();
    event.stopPropagation();

    if (product.stock <= 0) {
      toast.error("This product is currently out of stock.");
      return;
    }
    if (!user) {
      toast.info("Please log in to add items to your cart.");
      return;
    }
    try {
      await addToCart(product.id, 1, product.scaleOptions?.[0]);
      toast.success("Added to cart!");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not add to cart. Please try again.");
    }
  }

  const displayedAnime = animeCategories.length > 0 ? animeCategories : defaultAnimeCategories;

  return (
    <div className="bg-[#0B0C10] min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[600px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0C10] via-[#1F2833]/80 to-transparent z-10" />
        <img
          src="https://images.unsplash.com/photo-1578632767115-351597cf2477?w=1920&h=600&fit=crop"
          alt="Hero"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 max-w-[1400px] mx-auto px-6 h-full flex items-center">
          <div className="max-w-2xl">
            <h1 className="text-6xl font-bold text-white mb-6 leading-tight">
              UNLEASH YOUR
              <br />
              <span className="text-[#FF6B35]">FANDOM</span>
            </h1>
            <p className="text-xl text-[#C5C6C7] mb-8">Authentic Figures & Apparel from Your Favorite Series</p>
            <div className="flex items-center gap-4 mb-6">
              <Link
                to="/products"
                className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)] hover:shadow-[0_0_30px_rgba(255,107,53,0.5)]"
              >
                Shop Exclusive Pre-Orders
              </Link>
            </div>
            <div className="flex items-center gap-3 bg-[#1F2833]/80 backdrop-blur-md px-6 py-4 rounded-lg border border-[#FF6B35]/30 inline-flex">
              <Clock className="w-6 h-6 text-[#FF6B35]" />
              <div>
                <p className="text-sm text-[#C5C6C7]">Daily Drop Ends In</p>
                <p className="text-2xl font-bold text-white font-mono">{countdown || "23:59:59"}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Anime Hub - CAROUSEL VERSION */}
      <section className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-4xl font-bold text-white">Trending Anime</h2>
          {/* Custom Navigation Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="trending-prev"
              className="p-2 rounded-lg bg-[#1F2833] border border-white/10 hover:border-[#FF6B35] text-white transition-colors"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              id="trending-next"
              className="p-2 rounded-lg bg-[#1F2833] border border-white/10 hover:border-[#FF6B35] text-white transition-colors"
              aria-label="Next slide"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>

        <Swiper
          modules={[Navigation, Autoplay]}
          navigation={{
            prevEl: "#trending-prev",
            nextEl: "#trending-next",
          }}
          autoplay={{
            delay: 3500,
            disableOnInteraction: false,
          }}
          spaceBetween={16}
          slidesPerView={2}
          breakpoints={{
            640: { slidesPerView: 3 },
            1024: { slidesPerView: 6 },
          }}
          className="w-full"
        >
          {displayedAnime.map((anime) => (
            <SwiperSlide key={anime.id}>
              <Link
                to={`/search?q=${encodeURIComponent(anime.name)}`}
                className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all hover:scale-105 block"
              >
                <img src={anime.image} alt={anime.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                <div className="absolute inset-0 flex items-end justify-center p-4">
                  <h3 className="font-bold text-white text-center group-hover:text-[#FF6B35] transition-colors line-clamp-2">
                    {anime.name}
                  </h3>
                </div>
              </Link>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Featured Products */}
      <section className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-4xl font-bold text-white">Featured Products</h2>
          <Link to="/products" className="text-[#FF6B35] hover:text-[#FF8555] font-bold transition-colors">
            View All →
          </Link>
        </div>

        {isLoading && <p className="text-[#C5C6C7]">Loading products...</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group bg-[#1F2833] rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all hover:shadow-[0_0_30px_rgba(255,107,53,0.2)]"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                {product.stock === 0 ? (
                  <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm">
                    Out of Stock
                  </div>
                ) : product.tag ? (
                  <div className="absolute top-4 left-4 bg-[#FF6B35] text-white px-3 py-1 rounded-full text-sm">
                    {product.tag}
                  </div>
                ) : null}
                {product.stock > 0 && (
                  <button
                    onClick={(e) => handleAddToCart(e, product)}
                    className="absolute bottom-4 right-4 bg-[#FF6B35] p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#FF8555] shadow-lg"
                    aria-label="Add to cart"
                  >
                    <Plus className="w-5 h-5 text-white" />
                  </button>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold text-white mb-2 group-hover:text-[#FF6B35] transition-colors line-clamp-2">
                  {product.name}
                </h3>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(product.rating) ? "fill-[#FF6B35] text-[#FF6B35]" : "text-[#C5C6C7]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-[#C5C6C7]">{product.rating}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-white">${product.price.toFixed(2)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-[#C5C6C7] line-through">${product.originalPrice.toFixed(2)}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Community Section */}
      <section className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="bg-gradient-to-br from-[#1F2833] to-[#0B0C10] rounded-2xl p-12 border border-white/10">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-bold text-white mb-4">Join Our Community</h2>
            <p className="text-xl text-[#C5C6C7]">See how fellow fans are styling their merch</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {communityImages.map((image, i) => (
              <Link key={i} to="/products" className="relative aspect-square rounded-xl overflow-hidden group block">
                <img
                  src={image}
                  alt={`Community ${i + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="bg-white text-[#0B0C10] px-6 py-3 rounded-lg font-bold">Shop the Look</span>
                </div>
              </Link>
            ))}
          </div>
          <div className="text-center">
            <a
              href="https://instagram.com/true_warrior_merch"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-[#8A2BE2] hover:bg-[#9B3CF2] text-white px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(138,43,226,0.3)] hover:shadow-[0_0_30px_rgba(138,43,226,0.5)]"
            >
              Share Your Style on Instagram (@true_warrior_merch)
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}