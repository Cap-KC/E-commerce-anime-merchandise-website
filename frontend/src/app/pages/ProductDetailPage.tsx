// ============================================================================
// src/app/pages/ProductDetailPage.tsx
//
// Reads the ":id" from the URL (via useParams), fetches that ONE product
// from the backend, and wires the Scale selector / Quantity selector /
// "Add to Cart" button up to real state and the real cart API.
// ============================================================================

import { Star, Heart, Minus, Plus, Shield, Truck, RefreshCcw, ChevronDown } from "lucide-react";
import { Link, useParams } from "react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import * as Accordion from "@radix-ui/react-accordion";
import { api, ApiError } from "../../lib/api";
import type { Product } from "../../lib/types";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addToCart } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedScale, setSelectedScale] = useState<string | undefined>(undefined);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    if (!id) return;
    try {
      const saved: string[] = JSON.parse(localStorage.getItem("animestore_wishlist") || "[]");
      setIsWishlisted(saved.includes(id));
    } catch {
      setIsWishlisted(false);
    }
  }, [id]);

  function toggleWishlist() {
    if (!id) return;
    try {
      const saved: string[] = JSON.parse(localStorage.getItem("animestore_wishlist") || "[]");
      const next = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
      localStorage.setItem("animestore_wishlist", JSON.stringify(next));
      setIsWishlisted(next.includes(id));
      toast.success(next.includes(id) ? "Saved to wishlist." : "Removed from wishlist.");
    } catch {
      toast.error("Could not update wishlist.");
    }
  }

  // Re-fetch whenever the :id in the URL changes (e.g. clicking a related product)
  useEffect(() => {
    if (!id) return;

    setIsLoading(true);
    setNotFound(false);
    setSelectedImage(0);
    setQuantity(1);

    api
      .get<{ product: Product }>(`/products/${id}`)
      .then((data) => {
        setProduct(data.product);
        setSelectedScale(data.product.scaleOptions?.[0]);

        // "Related products" = other items from the same category, minus this one
        return api.get<{ products: Product[] }>(`/products?category=${encodeURIComponent(data.product.category)}`);
      })
      .then((data) => {
        setRelatedProducts(data.products.filter((p) => p.id !== id).slice(0, 4));
      })
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    if (product.stock <= 0) {
      toast.error("This product is currently out of stock.");
      return;
    }
    if (!user) {
      toast.info("Please log in to add items to your cart.");
      return;
    }
    setIsAddingToCart(true);
    try {
      await addToCart(product.id, quantity, selectedScale);
      toast.success("Added to cart!");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not add to cart. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  }

  if (isLoading) {
    return <div className="bg-[#0B0C10] min-h-screen flex items-center justify-center text-[#C5C6C7]">Loading...</div>;
  }

  if (notFound || !product) {
    return (
      <div className="bg-[#0B0C10] min-h-screen flex flex-col items-center justify-center text-center px-6">
        <h1 className="text-3xl font-bold text-white mb-3">Product not found</h1>
        <Link to="/" className="text-[#FF6B35] hover:text-[#FF8555] font-bold">
          ← Back to shopping
        </Link>
      </div>
    );
  }

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null;

  return (
    <div className="bg-[#0B0C10] min-h-screen">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-8 text-[#C5C6C7]">
          <Link to="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to={`/search?category=${encodeURIComponent(product.category)}`} className="hover:text-[#FF6B35] transition-colors">
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-white">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Left Column - Image Gallery */}
          <div className="flex gap-4">
            <div className="flex flex-col gap-3">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`w-20 h-24 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === index ? "border-[#FF6B35] shadow-[0_0_15px_rgba(255,107,53,0.4)]" : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <img src={image} alt={`Product view ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            <div className="flex-1 relative rounded-2xl overflow-hidden bg-[#1F2833] border border-white/10">
              <img src={product.images[selectedImage]} alt={product.name} className="w-full h-full object-cover" />
              <div className="absolute top-4 right-4 bg-[#FF6B35] text-white px-4 py-2 rounded-full font-bold">
                Official Authenticity
              </div>
            </div>
          </div>

          {/* Right Column - Product Info */}
          <div>
            <div className="mb-6">
              <p className="text-[#C5C6C7] mb-2">{product.series}</p>
              <h1 className="text-4xl font-bold text-white mb-4">{product.name}</h1>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${i < Math.floor(product.rating) ? "fill-[#FF6B35] text-[#FF6B35]" : "text-[#C5C6C7]"}`}
                    />
                  ))}
                </div>
                <span className="text-[#C5C6C7]">
                  {product.rating} ({product.reviewCount} reviews)
                </span>
              </div>
              {product.stock === 0 ? (
                <div className="inline-block bg-red-500/20 border border-red-500 text-red-400 px-4 py-2 rounded-full mb-6">
                  <span className="font-bold">Out of Stock</span>
                </div>
              ) : product.stock <= 10 ? (
                <div className="inline-block bg-[#FF6B35]/20 border border-[#FF6B35] text-[#FF6B35] px-4 py-2 rounded-full mb-6">
                  <span className="font-bold">Only {product.stock} left!</span>
                </div>
              ) : null}
            </div>

            {/* Pricing */}
            <div className="mb-8">
              <div className="flex items-baseline gap-4 mb-2">
                <span className="text-5xl font-bold text-white">${product.price.toFixed(2)}</span>
                {product.originalPrice && (
                  <span className="text-2xl text-[#C5C6C7] line-through">${product.originalPrice.toFixed(2)}</span>
                )}
                {discountPercent && (
                  <span className="bg-[#FF6B35] text-white px-3 py-1 rounded-full">Save {discountPercent}%</span>
                )}
              </div>
              <p className="text-[#C5C6C7]">Free shipping on orders over $75</p>
            </div>

            {/* Scale Selector */}
            {product.scaleOptions.length > 0 && (
              <div className="mb-6">
                <label className="block text-white mb-3">Scale / Type</label>
                <div className="flex gap-3 flex-wrap">
                  {product.scaleOptions.map((scale) => (
                    <button
                      key={scale}
                      onClick={() => setSelectedScale(scale)}
                      className={`px-6 py-3 rounded-lg border-2 font-bold transition-all ${
                        selectedScale === scale
                          ? "bg-[#FF6B35] border-[#FF6B35] text-white shadow-[0_0_20px_rgba(255,107,53,0.3)]"
                          : "bg-[#1F2833] border-white/10 text-[#C5C6C7] hover:border-[#FF6B35]/50"
                      }`}
                    >
                      {scale}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="mb-8">
              <label className="block text-white mb-3">Quantity</label>
              <div className="flex items-center gap-4">
                <div className="flex items-center bg-[#1F2833] border border-white/10 rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={product.stock === 0 || quantity <= 1}
                    className="p-4 hover:bg-white/5 disabled:opacity-40 transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-5 h-5 text-white" />
                  </button>
                  <span className="px-6 text-xl font-bold text-white">{product.stock === 0 ? 0 : quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(Math.min(5, product.stock), quantity + 1))}
                    disabled={product.stock === 0 || quantity >= Math.min(5, product.stock)}
                    className="p-4 hover:bg-white/5 disabled:opacity-40 transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-5 h-5 text-white" />
                  </button>
                </div>
                <span className="text-[#C5C6C7]">
                  {product.stock === 0 ? "Currently unavailable" : `Max ${Math.min(5, product.stock)} per customer`}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mb-8">
              <button
                onClick={handleAddToCart}
                disabled={isAddingToCart || product.stock === 0}
                className="flex-1 bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)] hover:shadow-[0_0_30px_rgba(255,107,53,0.5)]"
              >
                {product.stock === 0 ? "OUT OF STOCK" : isAddingToCart ? "ADDING..." : "ADD TO CART"}
              </button>
              <button
                type="button"
                onClick={toggleWishlist}
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                className={`border p-4 rounded-lg transition-all ${
                  isWishlisted
                    ? "bg-[#FF6B35]/20 border-[#FF6B35] text-[#FF6B35]"
                    : "bg-[#1F2833] hover:bg-[#2A3540] border-white/10 text-white"
                }`}
              >
                <Heart className={`w-6 h-6 ${isWishlisted ? "fill-[#FF6B35]" : ""}`} />
              </button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-3 gap-4 mb-8 p-6 bg-[#1F2833] rounded-xl border border-white/10">
              <Feature icon={<Shield className="w-5 h-5 text-[#FF6B35]" />} title="Authentic" subtitle="Guaranteed" />
              <Feature icon={<Truck className="w-5 h-5 text-[#FF6B35]" />} title="Free Ship" subtitle="Over $75" />
              <Feature icon={<RefreshCcw className="w-5 h-5 text-[#FF6B35]" />} title="Returns" subtitle="30 Days" />
            </div>

            {/* Product Specs Accordion */}
            <Accordion.Root type="multiple" className="space-y-3">
              <Accordion.Item value="description" className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden">
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between p-6 text-left group">
                    <span className="text-lg font-bold text-white group-hover:text-[#FF6B35] transition-colors">
                      Product Description
                    </span>
                    <ChevronDown className="w-5 h-5 text-[#C5C6C7] transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-6 pb-6 text-[#C5C6C7] leading-relaxed">
                  <p>{product.description}</p>
                </Accordion.Content>
              </Accordion.Item>

              <Accordion.Item value="specifications" className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden">
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between p-6 text-left group">
                    <span className="text-lg font-bold text-white group-hover:text-[#FF6B35] transition-colors">
                      Specifications
                    </span>
                    <ChevronDown className="w-5 h-5 text-[#C5C6C7] transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-6 pb-6">
                  <div className="space-y-3 text-[#C5C6C7]">
                    {Object.entries(product.specs).map(([key, value]) => (
                      <div key={key} className="flex justify-between border-b border-white/10 pb-2 last:border-0">
                        <span className="capitalize">{key}</span>
                        <span className="text-white">{value}</span>
                      </div>
                    ))}
                  </div>
                </Accordion.Content>
              </Accordion.Item>

              <Accordion.Item value="shipping" className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden">
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between p-6 text-left group">
                    <span className="text-lg font-bold text-white group-hover:text-[#FF6B35] transition-colors">
                      Shipping & Returns
                    </span>
                    <ChevronDown className="w-5 h-5 text-[#C5C6C7] transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-6 pb-6 text-[#C5C6C7] space-y-3">
                  <p>
                    <strong className="text-white">Shipping:</strong> Free standard shipping on orders over $75.
                    Express shipping available. Pre-orders ship upon official release.
                  </p>
                  <p>
                    <strong className="text-white">Returns:</strong> 30-day return policy for unopened items. Must
                    be in original packaging with all accessories included.
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            </Accordion.Root>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="py-8">
            <h2 className="text-3xl font-bold text-white mb-8">You Might Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {relatedProducts.map((related) => (
                <Link
                  key={related.id}
                  to={`/product/${related.id}`}
                  className="group bg-[#1F2833] rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all"
                >
                  <div className="aspect-[3/4] overflow-hidden">
                    <img
                      src={related.images[0]}
                      alt={related.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-white mb-2 group-hover:text-[#FF6B35] transition-colors line-clamp-2">
                      {related.name}
                    </h3>
                    <p className="text-xl font-bold text-white">${related.price.toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Feature({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="bg-[#FF6B35]/20 p-2 rounded-lg">{icon}</div>
      <div>
        <p className="text-white">{title}</p>
        <p className="text-xs text-[#C5C6C7]">{subtitle}</p>
      </div>
    </div>
  );
}
