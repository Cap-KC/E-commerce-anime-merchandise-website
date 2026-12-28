// src/app/pages/AllProductsPage.tsx

import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Star, Plus, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "../../lib/api";
import type { Product } from "../../lib/types";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

export function AllProductsPage() {
  const { addToCart } = useCart();
  const { user } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortOption, setSortOption] = useState<string>("newest");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const ITEMS_PER_PAGE = 12;

  useEffect(() => {
    api
      .get<{ categories: string[] }>("/products/categories")
      .then((data) => setCategories(["All", ...data.categories]))
      .catch(() => console.error("Could not load categories"));
  }, []);

  useEffect(() => {
    setIsLoading(true);
    let url = `/products?page=${currentPage}&limit=${ITEMS_PER_PAGE}&sort=${sortOption}`;
    if (selectedCategory !== "All") {
      url += `&category=${encodeURIComponent(selectedCategory)}`;
    }

    api
      .get<{ products: Product[]; totalPages: number }>(url)
      .then((data: any) => {
        // Handles structure whether nested under data or returned directly
        const res = data.data || data;
        setProducts(res.products || []);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => toast.error("Failed to load catalog products."))
      .finally(() => setIsLoading(false));
  }, [selectedCategory, sortOption, currentPage]);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1); // Reset to page 1 on category change
  };

  const handleSortChange = (sort: string) => {
    setSortOption(sort);
    setCurrentPage(1); // Reset to page 1 on sort change
  };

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

  return (
    <div className="bg-[#0B0C10] min-h-screen py-12 px-6">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="mb-8 border-b border-white/10 pb-6">
          <h1 className="text-4xl font-bold text-white mb-2">All Products</h1>
          <p className="text-[#C5C6C7]">Browse our complete collection of authentic anime merch and collectibles.</p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 bg-[#1F2833] p-4 rounded-xl border border-white/10">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            <Filter className="w-5 h-5 text-[#FF6B35] shrink-0 mr-2" />
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#FF6B35] text-white"
                    : "bg-[#0B0C10] text-[#C5C6C7] hover:text-white border border-white/10"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            <label htmlFor="sort" className="text-sm text-[#C5C6C7] whitespace-nowrap">
              Sort By:
            </label>
            <select
              id="sort"
              value={sortOption}
              onChange={(e) => handleSortChange(e.target.value)}
              className="bg-[#0B0C10] text-white border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF6B35]"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="text-center py-20 text-[#C5C6C7]">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 text-[#C5C6C7]">No products found.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <Link
                  key={product.id}
                  to={`/product/${product.id}`}
                  className="group bg-[#1F2833] rounded-xl overflow-hidden border border-white/10 hover:border-[#FF6B35] transition-all hover:shadow-[0_0_30px_rgba(255,107,53,0.2)]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden">
                    <img
                      src={product.images[0] || "/placeholder.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    {product.stock === 0 ? (
                      <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                        Out of Stock
                      </div>
                    ) : product.tag ? (
                      <div className="absolute top-4 left-4 bg-[#FF6B35] text-white px-3 py-1 rounded-full text-sm font-semibold">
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
                      <span className="text-2xl font-bold text-white">${Number(product.price).toFixed(2)}</span>
                      {product.originalPrice && (
                        <span className="text-sm text-[#C5C6C7] line-through">
                          ${Number(product.originalPrice).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination Controls at Bottom */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg bg-[#1F2833] border border-white/10 text-white hover:border-[#FF6B35] disabled:opacity-40 disabled:hover:border-white/10 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {[...Array(totalPages)].map((_, index) => {
                  const pageNum = index + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                        currentPage === pageNum
                          ? "bg-[#FF6B35] text-white shadow-[0_0_15px_rgba(255,107,53,0.4)]"
                          : "bg-[#1F2833] text-[#C5C6C7] border border-white/10 hover:text-white hover:border-[#FF6B35]"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg bg-[#1F2833] border border-white/10 text-white hover:border-[#FF6B35] disabled:opacity-40 disabled:hover:border-white/10 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}