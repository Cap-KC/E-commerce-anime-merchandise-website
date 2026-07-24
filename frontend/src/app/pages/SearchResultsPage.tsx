// ============================================================================
// src/app/pages/SearchResultsPage.tsx
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Star } from "lucide-react";
import { api } from "../../lib/api";
import type { Product } from "../../lib/types";

export function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q");
  const category = searchParams.get("category");

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const endpoint = query
      ? `/products/search?q=${encodeURIComponent(query)}`
      : `/products?category=${encodeURIComponent(category || "")}`;

    api
      .get<any>(endpoint)
      .then((data) => {
        // Handle direct array, data.products, or data.data
        if (Array.isArray(data)) {
          setProducts(data);
        } else if (Array.isArray(data?.products)) {
          setProducts(data.products);
        } else if (Array.isArray(data?.data)) {
          setProducts(data.data);
        } else {
          setProducts([]);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch products:", err);
        setProducts([]);
      })
      .finally(() => setIsLoading(false));
  }, [query, category]);

  const heading = query ? `Results for "${query}"` : category ? category : "All Products";

  // Helper to extract image URL safely (whether it's string[] or [{url: '...'}])
  const getImageUrl = (product: any) => {
    if (!product?.images || product.images.length === 0) {
      return "https://via.placeholder.com/300x400?text=No+Image";
    }
    const img = product.images[0];
    return typeof img === "string" ? img : img.url || "https://via.placeholder.com/300x400?text=No+Image";
  };

  // Helper to format price safely whether it's string or number
  const formatPrice = (price: any) => {
    const num = Number(price);
    return isNaN(num) ? "0.00" : num.toFixed(2);
  };

  const safeProductsList = Array.isArray(products) ? products : [];

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-12">
      <div className="max-w-[1400px] mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">{heading}</h1>
        <p className="text-[#C5C6C7] mb-8">{isLoading ? "Searching..." : `${safeProductsList.length} item(s) found`}</p>

        {!isLoading && safeProductsList.length === 0 && (
          <p className="text-[#C5C6C7]">No products matched your search. Try a different term.</p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {safeProductsList.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="bg-[#1F2833] border border-white/10 rounded-xl overflow-hidden hover:border-[#FF6B35]/50 transition-all group"
            >
              <div className="aspect-[4/5] overflow-hidden">
                <img
                  src={getImageUrl(product)}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#C5C6C7] mb-1">{product.series}</p>
                <h3 className="text-white font-bold text-sm mb-2 line-clamp-2">{product.name}</h3>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                  <span className="text-xs text-[#C5C6C7]">
                    {product.rating ?? 0} ({product.reviewCount ?? 0})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#FF6B35] font-bold">${formatPrice(product.price)}</span>
                  {product.originalPrice && (
                    <span className="text-[#C5C6C7] text-sm line-through">${formatPrice(product.originalPrice)}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}