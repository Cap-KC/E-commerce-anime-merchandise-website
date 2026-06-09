import { Star, Heart, Minus, Plus, Shield, Truck, RefreshCcw, ChevronDown } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";
import * as Accordion from "@radix-ui/react-accordion";

const productImages = [
  "https://images.unsplash.com/photo-1601814933824-fd0b574dd592?w=800&h=1000&fit=crop",
  "https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=800&h=1000&fit=crop",
  "https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=800&h=1000&fit=crop",
  "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&h=1000&fit=crop",
];

const relatedProducts = [
  {
    id: 2,
    name: "Gojo Satoru Figure",
    price: 179.99,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&h=500&fit=crop",
  },
  {
    id: 3,
    name: "Nezuko Kamado Scale",
    price: 159.99,
    image: "https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=400&h=500&fit=crop",
  },
  {
    id: 4,
    name: "Eren Yeager Premium",
    price: 199.99,
    image: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&h=500&fit=crop",
  },
  {
    id: 5,
    name: "Deku Hero Costume",
    price: 89.99,
    image: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=400&h=500&fit=crop",
  },
];

export function ProductDetailPage() {
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("1/8");

  const sizes = ["1/7", "1/8", "Nendoroid"];

  return (
    <div className="bg-[#0B0C10] min-h-screen">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-8 text-[#C5C6C7]">
          <Link to="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to="/" className="hover:text-[#FF6B35] transition-colors">
            Figures
          </Link>
          <span>/</span>
          <Link to="/" className="hover:text-[#FF6B35] transition-colors">
            Scale Figures
          </Link>
          <span>/</span>
          <span className="text-white">Chainsaw Man Denji</span>
        </nav>

        {/* Product Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Left Column - Image Gallery */}
          <div className="flex gap-4">
            {/* Thumbnail Column */}
            <div className="flex flex-col gap-3">
              {productImages.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`w-20 h-24 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === index
                      ? "border-[#FF6B35] shadow-[0_0_15px_rgba(255,107,53,0.4)]"
                      : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <img
                    src={image}
                    alt={`Product view ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            {/* Main Image */}
            <div className="flex-1 relative rounded-2xl overflow-hidden bg-[#1F2833] border border-white/10">
              <img
                src={productImages[selectedImage]}
                alt="Chainsaw Man Denji Figure"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 right-4 bg-[#FF6B35] text-white px-4 py-2 rounded-full font-bold">
                Official Authenticity
              </div>
            </div>
          </div>

          {/* Right Column - Product Info */}
          <div>
            <div className="mb-6">
              <p className="text-[#C5C6C7] mb-2">MAPPA Studio / Good Smile Company</p>
              <h1 className="text-4xl font-bold text-white mb-4">
                Chainsaw Man Denji Premium Scale Figure
              </h1>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < 4
                          ? "fill-[#FF6B35] text-[#FF6B35]"
                          : "text-[#C5C6C7]"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[#C5C6C7]">4.8 (127 reviews)</span>
              </div>
              <div className="inline-block bg-[#FF6B35]/20 border border-[#FF6B35] text-[#FF6B35] px-4 py-2 rounded-full mb-6">
                <span className="font-bold">Only 5 left!</span> Pre-order ships July 2026
              </div>
            </div>

            {/* Pricing */}
            <div className="mb-8">
              <div className="flex items-baseline gap-4 mb-2">
                <span className="text-5xl font-bold text-white">$189.99</span>
                <span className="text-2xl text-[#C5C6C7] line-through">$249.99</span>
                <span className="bg-[#FF6B35] text-white px-3 py-1 rounded-full">
                  Save 24%
                </span>
              </div>
              <p className="text-[#C5C6C7]">Free shipping on orders over $75</p>
            </div>

            {/* Size/Scale Selector */}
            <div className="mb-6">
              <label className="block text-white mb-3">
                Scale / Type
              </label>
              <div className="flex gap-3">
                {sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-6 py-3 rounded-lg border-2 font-bold transition-all ${
                      selectedSize === size
                        ? "bg-[#FF6B35] border-[#FF6B35] text-white shadow-[0_0_20px_rgba(255,107,53,0.3)]"
                        : "bg-[#1F2833] border-white/10 text-[#C5C6C7] hover:border-[#FF6B35]/50"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="mb-8">
              <label className="block text-white mb-3">
                Quantity
              </label>
              <div className="flex items-center gap-4">
                <div className="flex items-center bg-[#1F2833] border border-white/10 rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-4 hover:bg-white/5 transition-colors"
                  >
                    <Minus className="w-5 h-5 text-white" />
                  </button>
                  <span className="px-6 text-xl font-bold text-white">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(5, quantity + 1))}
                    className="p-4 hover:bg-white/5 transition-colors"
                  >
                    <Plus className="w-5 h-5 text-white" />
                  </button>
                </div>
                <span className="text-[#C5C6C7]">Max 5 per customer</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mb-8">
              <button className="flex-1 bg-[#FF6B35] hover:bg-[#FF8555] text-white py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)] hover:shadow-[0_0_30px_rgba(255,107,53,0.5)]">
                ADD TO CART
              </button>
              <button className="bg-[#1F2833] hover:bg-[#2A3540] border border-white/10 text-white p-4 rounded-lg transition-all">
                <Heart className="w-6 h-6" />
              </button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-3 gap-4 mb-8 p-6 bg-[#1F2833] rounded-xl border border-white/10">
              <div className="flex items-center gap-3">
                <div className="bg-[#FF6B35]/20 p-2 rounded-lg">
                  <Shield className="w-5 h-5 text-[#FF6B35]" />
                </div>
                <div>
                  <p className="text-white">Authentic</p>
                  <p className="text-xs text-[#C5C6C7]">Guaranteed</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-[#FF6B35]/20 p-2 rounded-lg">
                  <Truck className="w-5 h-5 text-[#FF6B35]" />
                </div>
                <div>
                  <p className="text-white">Free Ship</p>
                  <p className="text-xs text-[#C5C6C7]">Over $75</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-[#FF6B35]/20 p-2 rounded-lg">
                  <RefreshCcw className="w-5 h-5 text-[#FF6B35]" />
                </div>
                <div>
                  <p className="text-white">Returns</p>
                  <p className="text-xs text-[#C5C6C7]">30 Days</p>
                </div>
              </div>
            </div>

            {/* Product Specs Accordion */}
            <Accordion.Root type="multiple" className="space-y-3">
              <Accordion.Item
                value="description"
                className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="w-full flex items-center justify-between p-6 text-left group">
                    <span className="text-lg font-bold text-white group-hover:text-[#FF6B35] transition-colors">
                      Product Description
                    </span>
                    <ChevronDown className="w-5 h-5 text-[#C5C6C7] transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-6 pb-6 text-[#C5C6C7] leading-relaxed">
                  <p>
                    This premium scale figure captures Denji in his iconic Chainsaw Man form with incredible detail.
                    Officially licensed by MAPPA and manufactured by Good Smile Company, this collectible features
                    dynamic posing, removable chainsaws, and a detailed base inspired by the anime's intense battle scenes.
                  </p>
                </Accordion.Content>
              </Accordion.Item>

              <Accordion.Item
                value="specifications"
                className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden"
              >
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
                    <div className="flex justify-between border-b border-white/10 pb-2">
                      <span>Height</span>
                      <span className="text-white">28.5 cm / 11.2 inches</span>
                    </div>
                    <div className="flex justify-between border-b border-white/10 pb-2">
                      <span>Material</span>
                      <span className="text-white">PVC & ABS</span>
                    </div>
                    <div className="flex justify-between border-b border-white/10 pb-2">
                      <span>Scale</span>
                      <span className="text-white">1/8</span>
                    </div>
                    <div className="flex justify-between border-b border-white/10 pb-2">
                      <span>Release Date</span>
                      <span className="text-white">July 2026</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Manufacturer</span>
                      <span className="text-white">Good Smile Company</span>
                    </div>
                  </div>
                </Accordion.Content>
              </Accordion.Item>

              <Accordion.Item
                value="shipping"
                className="bg-[#1F2833] rounded-lg border border-white/10 overflow-hidden"
              >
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
                    <strong className="text-white">Returns:</strong> 30-day return policy for unopened items.
                    Must be in original packaging with all accessories included.
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            </Accordion.Root>
          </div>
        </div>

        {/* Related Products */}
        <section className="py-8">
          <h2 className="text-3xl font-bold text-white mb-8">You Might Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map((product) => (
              <Link
                key={product.id}
                to={`/product/${product.id}`}
                className="group bg-[#1F2833] rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all"
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-white mb-2 group-hover:text-[#FF6B35] transition-colors">
                    {product.name}
                  </h3>
                  <p className="text-xl font-bold text-white">${product.price}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
