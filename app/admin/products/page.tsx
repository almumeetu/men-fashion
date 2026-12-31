"use client";
import { useEffect, useState, useCallback } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Link from "next/link";
import Image from "next/image";
import {
  FiSearch,
  FiRefreshCw,
  FiEdit2,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiBox,
  FiPackage,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface ProductVariant {
  id: number;
  sku: string;
  total_stock_count: number;
  is_active: boolean;
  current_pricing: {
    unit_price: string;
    retail_price: string;
  };
  option_values: { name: { en: string }; option_name: { en: string } }[];
}

interface Product {
  id: number;
  name: { en: string };
  thumbnail: string;
  status: string;
  is_active: boolean;
  created_at: string;
  variants: ProductVariant[];
  category?: { name: { en: string } };
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

function StatusBadge({ status, is_active }: { status: string; is_active: boolean }) {
  if (!is_active) {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
        Inactive
      </span>
    );
  }
  if (status === "published") {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
        Published
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
      Draft
    </span>
  );
}

function getTotalStock(variants: ProductVariant[]) {
  return variants.reduce((sum, v) => sum + (v.total_stock_count || 0), 0);
}

function getBasePrice(variants: ProductVariant[]) {
  if (!variants.length) return "—";
  return variants[0].current_pricing?.unit_price || "—";
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        per_page: "15",
      });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`${API_BASE_URL}/products?${params}`);
      const json = await res.json();

      setProducts(json.data || []);
      const meta = json.meta || {};
      setPagination({
        current_page: meta.current_page || 1,
        last_page: meta.last_page || 1,
        per_page: meta.per_page || 15,
        total: meta.total || 0,
      });
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
  };

  const totalPages = pagination.last_page;
  const from = (pagination.current_page - 1) * pagination.per_page + 1;
  const to = Math.min(pagination.current_page * pagination.per_page, pagination.total);

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-gray-100">
        <AdminSidebar />

        <main className="flex-1 md:ml-56 pt-16 md:pt-0">
          <div className="px-4 md:px-6 py-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-gray-800">Products</h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Total{" "}
                  <span className="font-semibold text-gray-700">{pagination.total}</span>{" "}
                  products
                </p>
              </div>
              <button
                onClick={fetchProducts}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
              >
                <FiRefreshCw className={loading ? "animate-spin" : ""} size={14} />
                Refresh
              </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-5">
              <div className="flex flex-col sm:flex-row gap-3">
                <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search products by name..."
                      className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium transition"
                  >
                    Search
                  </button>
                </form>

                <div className="flex items-center gap-2">
                  <FiFilter className="text-gray-400 shrink-0" />
                  <select
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                    className="border border-gray-200 rounded-lg text-sm text-gray-700 py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent bg-white"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              {loading ? (
                <div className="p-6 space-y-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="p-16 text-center text-gray-400">
                  <FiBox size={40} className="mx-auto mb-3 opacity-30" />
                  <p>No products found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Product</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Category</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Variants</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Stock</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Price</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {products.map((product) => {
                        const totalStock = getTotalStock(product.variants);
                        const basePrice = getBasePrice(product.variants);
                        return (
                          <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-gray-100 shrink-0 relative">
                                  {product.thumbnail ? (
                                    <Image
                                      src={product.thumbnail}
                                      alt={product.name.en}
                                      fill
                                      className="object-cover"
                                      unoptimized
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <FiPackage className="text-gray-300" size={18} />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-800 text-sm leading-snug max-w-[180px] line-clamp-2">
                                    {product.name.en}
                                  </p>
                                  <p className="text-xs text-gray-400 mt-0.5">ID: {product.id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 hidden sm:table-cell">
                              <span className="text-xs text-gray-500">
                                {product.category?.name?.en || "—"}
                              </span>
                            </td>
                            <td className="px-4 py-3 hidden md:table-cell">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                                {product.variants.length}
                              </span>
                            </td>
                            <td className="px-4 py-3 hidden lg:table-cell">
                              <span className={`text-xs font-medium ${totalStock < 10 ? "text-red-600" : "text-gray-700"}`}>
                                {totalStock.toLocaleString()}
                              </span>
                            </td>
                            <td className="px-4 py-3 hidden md:table-cell">
                              <span className="text-xs font-medium text-gray-700">{basePrice}</span>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={product.status} is_active={product.is_active} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Link
                                href={`/admin/products/${product.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg text-xs font-medium transition"
                              >
                                <FiEdit2 size={11} />
                                Edit
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {!loading && products.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-4 border-t border-gray-100 gap-3">
                  <p className="text-sm text-gray-500">
                    Showing {from}–{to} of {pagination.total} products
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <FiChevronLeft size={16} />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let page: number;
                      if (totalPages <= 5) page = i + 1;
                      else if (currentPage <= 3) page = i + 1;
                      else if (currentPage >= totalPages - 2) page = totalPages - 4 + i;
                      else page = currentPage - 2 + i;
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                            currentPage === page
                              ? "bg-orange-500 text-white"
                              : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <FiChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </AdminGuard>
  );
}
