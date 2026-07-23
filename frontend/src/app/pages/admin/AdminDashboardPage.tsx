// ============================================================================
// src/app/pages/admin/AdminDashboardPage.tsx
//
// The main admin screen: a few at-a-glance stats about the catalog, plus a
// searchable/filterable table of every product with Edit/Delete actions
// and a button to add a brand new one.
// ============================================================================

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  Boxes,
  Layers,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "../../../lib/api";
import type { Product } from "../../../lib/types";
import { ImageWithFallback } from "../../components/figma/ImageWithFallback";

const LOW_STOCK_THRESHOLD = 10;

export function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  function loadProducts() {
    setIsLoading(true);
    api
      .get<{ products: Product[] }>("/products")
      .then((data) => setProducts(data.products))
      .catch(() => toast.error("Could not load products. Is the backend running?"))
      .finally(() => setIsLoading(false));
  }

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products]
  );

  const stats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD).length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    return { totalProducts: products.length, totalStock, lowStock, outOfStock };
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search.trim() ||
        p.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        p.series.toLowerCase().includes(search.trim().toLowerCase());
      const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low" && p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD) ||
        (stockFilter === "out" && p.stock === 0);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete product. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-10">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-[#C5C6C7] mt-1">Manage your product catalog.</p>
          </div>
          <Link
            to="/admin/products/new"
            className="flex items-center gap-2 bg-[#FF6B35] hover:bg-[#e85a28] text-white font-semibold px-5 py-3 rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" /> Add Product
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard icon={<Layers className="w-5 h-5" />} label="Total Products" value={stats.totalProducts} />
          <StatCard icon={<Boxes className="w-5 h-5" />} label="Units In Stock" value={stats.totalStock} />
          <StatCard
            icon={<AlertTriangle className="w-5 h-5" />}
            label="Low Stock"
            value={stats.lowStock}
            accent="text-yellow-400"
          />
          <StatCard
            icon={<PackageX className="w-5 h-5" />}
            label="Out Of Stock"
            value={stats.outOfStock}
            accent="text-red-400"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#C5C6C7]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or series..."
              className="w-full bg-[#1F2833] border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as "all" | "low" | "out")}
            className="bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
          >
            <option value="all">All Stock Levels</option>
            <option value="low">Low Stock</option>
            <option value="out">Out Of Stock</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-[#1F2833] border border-white/10 rounded-xl overflow-hidden">
          {isLoading ? (
            <p className="text-[#C5C6C7] text-center py-16">Loading products...</p>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center text-center py-16">
              <Package className="w-12 h-12 text-[#C5C6C7] mb-3" />
              <p className="text-[#C5C6C7]">
                {products.length === 0 ? "No products yet. Add your first one!" : "No products match your filters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10 text-sm text-[#C5C6C7]">
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Stock</th>
                    <th className="px-5 py-3 font-medium">Rating</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => (
                    <tr key={product.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ImageWithFallback
                            src={product.images[0]}
                            alt={product.name}
                            className="w-12 h-14 object-cover rounded-md shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-white text-sm truncate max-w-[260px]">{product.name}</p>
                            <p className="text-[#C5C6C7] text-xs">{product.series}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[#C5C6C7] text-sm whitespace-nowrap">{product.category}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="text-white font-medium">${product.price.toFixed(2)}</span>
                        {product.originalPrice && (
                          <span className="text-[#C5C6C7] text-xs line-through ml-2">
                            ${product.originalPrice.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span
                          className={`text-sm font-medium ${
                            product.stock === 0
                              ? "text-red-400"
                              : product.stock < LOW_STOCK_THRESHOLD
                              ? "text-yellow-400"
                              : "text-green-400"
                          }`}
                        >
                          {product.stock === 0 ? "Out of stock" : `${product.stock} units`}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#C5C6C7] text-sm whitespace-nowrap">
                        {product.rating.toFixed(1)} ★ ({product.reviewCount})
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className="p-2 rounded-lg hover:bg-white/10 text-[#C5C6C7] hover:text-white transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => setDeleteTarget(product)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-[#C5C6C7] hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-[#1F2833] border border-white/10 rounded-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold text-white mb-2">Delete product?</h2>
            <p className="text-[#C5C6C7] text-sm mb-6">
              This will permanently remove <span className="text-white">"{deleteTarget.name}"</span> from your
              catalog. This can't be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg text-[#C5C6C7] hover:text-white hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent = "text-[#FF6B35]",
}: {
  icon: ReactNode;
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="bg-[#1F2833] border border-white/10 rounded-xl p-5">
      <div className={`flex items-center gap-2 mb-2 ${accent}`}>{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-[#C5C6C7] text-sm">{label}</p>
    </div>
  );
}
