import { Star, Plus, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";

const animeCategories = [
  { id: 1, name: "Chainsaw Man", image: "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?w=400&h=400&fit=crop" },
  { id: 2, name: "Jujutsu Kaisen", image: "https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=400&h=400&fit=crop" },
  { id: 3, name: "Demon Slayer", image: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&h=400&fit=crop" },
  { id: 4, name: "Attack on Titan", image: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&h=400&fit=crop" },
  { id: 5, name: "My Hero Academia", image: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=400&h=400&fit=crop" },
  { id: 6, name: "Spy x Family", image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=400&fit=crop" },
];

const featuredProducts = [
  {
    id: 1,
    name: "Chainsaw Man Denji Premium Figure",
    price: 189.99,
    originalPrice: 249.99,
    rating: 4.8,
    tag: "Pre-Order",
    image: "https://images.unsplash.com/photo-1601814933824-fd0b574dd592?w=500&h=600&fit=crop",
  },
  {
    id: 2,
    name: "Gojo Satoru Limited Edition Hoodie",
    price: 79.99,
    originalPrice: 99.99,
    rating: 4.9,
    tag: "Exclusive",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=500&h=600&fit=crop",
  },
  {
    id: 3,
    name: "Nezuko Kamado Scale Figure 1/7",
    price: 159.99,
    originalPrice: 199.99,
    rating: 5.0,
    tag: "Pre-Order",
    image: "https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=500&h=600&fit=crop",
  },
  {
    id: 4,
    name: "Attack on Titan Scout Regiment Jacket",
    price: 129.99,
    originalPrice: 159.99,
    rating: 4.7,
    tag: "Exclusive",
    image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&h=600&fit=crop",
  },
];

const communityImages = [
  "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&h=400&fit=crop",
];

export function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);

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
              UNLEASH YOUR<br />
              <span className="text-[#FF6B35]">FANDOM</span>
            </h1>
            <p className="text-xl text-[#C5C6C7] mb-8">
              Authentic Figures & Apparel from Your Favorite Series
            </p>
            <div className="flex items-center gap-4 mb-6">
              <button className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)] hover:shadow-[0_0_30px_rgba(255,107,53,0.5)]">
                Shop Exclusive Pre-Orders
              </button>
            </div>
            <div className="flex items-center gap-3 bg-[#1F2833]/80 backdrop-blur-md px-6 py-4 rounded-lg border border-[#FF6B35]/30 inline-flex">
              <Clock className="w-6 h-6 text-[#FF6B35]" />
              <div>
                <p className="text-sm text-[#C5C6C7]">Limited Edition Drop Ends In</p>
                <p className="text-2xl font-bold text-white">23:45:12</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Anime Hub */}
      <section className="max-w-[1400px] mx-auto px-6 py-16">
        <h2 className="text-4xl font-bold text-white mb-8">Trending Anime</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {animeCategories.map((anime) => (
            <button
              key={anime.id}
              className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all hover:scale-105"
            >
              <img
                src={anime.image}
                alt={anime.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute inset-0 flex items-end justify-center p-4">
                <h3 className="font-bold text-white text-center group-hover:text-[#FF6B35] transition-colors">
                  {anime.name}
                </h3>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-[1400px] mx-auto px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-4xl font-bold text-white">Featured Products</h2>
          <button className="text-[#FF6B35] hover:text-[#FF8555] transition-colors">
            View All →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group bg-[#1F2833] rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all hover:shadow-[0_0_30px_rgba(255,107,53,0.2)]"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 bg-[#FF6B35] text-white px-3 py-1 rounded-full">
                  {product.tag}
                </div>
                <button className="absolute bottom-4 right-4 bg-[#FF6B35] p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#FF8555] shadow-lg">
                  <Plus className="w-5 h-5 text-white" />
                </button>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-white mb-2 group-hover:text-[#FF6B35] transition-colors">
                  {product.name}
                </h3>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(product.rating)
                            ? "fill-[#FF6B35] text-[#FF6B35]"
                            : "text-[#C5C6C7]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-[#C5C6C7]">{product.rating}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-white">
                    ${product.price}
                  </span>
                  <span className="text-sm text-[#C5C6C7] line-through">
                    ${product.originalPrice}
                  </span>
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
            <p className="text-xl text-[#C5C6C7]">
              See how fellow fans are styling their merch
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {communityImages.map((image, i) => (
              <div
                key={i}
                className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer"
              >
                <img
                  src={image}
                  alt={`Community ${i + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button className="bg-white text-[#0B0C10] px-6 py-3 rounded-lg font-bold">
                    Shop the Look
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center">
            <button className="bg-[#8A2BE2] hover:bg-[#9B3CF2] text-white px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(138,43,226,0.3)] hover:shadow-[0_0_30px_rgba(138,43,226,0.5)]">
              Share Your Style on Instagram
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
