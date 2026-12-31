"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiAlertCircle, FiBox, FiCheck, FiChevronLeft, FiChevronRight,
  FiEdit2, FiFilter, FiMoreVertical, FiPackage, FiPlus, FiRefreshCw,
  FiSearch, FiTrash2, FiX, FiAlertTriangle,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface ProductVariant {
  id: number;
  sku: string;
  total_stock_count: number;
  is_active: boolean;
  current_pricing?: { unit_price?: string; retail_price?: string; id?: number };
  unit_prices?: { id?: number; uom_id?: number; unit_price?: { value?: number } | string; retail_price?: { value?: number } | string; is_base?: boolean }[];
  option_values?: { id?: number; name?: { en?: string }; option_name?: { en?: string } }[];
  media?: { original_url?: string }[];
}

interface Product {
  id: number;
  name: { en: string };
  thumbnail?: string;
  status: string;
  is_active: boolean;
  created_at?: string;
  variants: ProductVariant[];
  brand?: { name?: { en?: string } };
  category?: { name?: { en?: string } };
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

const D = {
  field: "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200",
};

const money = (v?: string | number) => {
  const n = Number(String(v ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) && String(v ?? "").trim() !== "" ? `৳${n.toLocaleString("en-BD")}` : "—";
};

const variantLabel = (v: ProductVariant) =>
  v.option_values?.length
    ? v.option_values.map((o) => `${o.option_name?.en || "Option"}: ${o.name?.en || "—"}`).join(" · ")
    : "Default";

function StatusBadge({ product }: { product: Product }) {
  const label = !product.is_active ? "Inactive" : product.status === "published" ? "Published" : "Draft";
  const cls = !product.is_active
    ? "border-gray-200 bg-gray-50 text-gray-500"
    : product.status === "published"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-amber-200 bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}

function StockBadge({ stock }: { stock: number }) {
  const low = stock > 0 && stock <= 10;
  const cls = low
    ? "border-amber-200 bg-amber-50 text-amber-700"
    : stock === 0
      ? "border-red-700/50 bg-red-900/30 text-red-600"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";
  const dot = low ? "bg-amber-400" : stock === 0 ? "bg-red-400" : "bg-emerald-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {stock === 0 ? "Out of stock" : low ? "Low stock" : "In stock"}
    </span>
  );
}

// ── Delete Confirm Modal ───────────────────────────────────────────────────────
function DeleteConfirmModal({
  title, message, onConfirm, onCancel, confirming,
}: {
  title: string; message: string; onConfirm: () => void; onCancel: () => void; confirming: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/30 p-4">
      <div className="w-full max-w-sm rounded-lg border border-gray-300 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-red-900/40 border border-red-700/50">
          <FiAlertTriangle size={20} className="text-red-600" />
        </div>
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        <p className="mt-1.5 text-sm text-gray-500">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="h-9 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-200">Cancel</button>
          <button onClick={onConfirm} disabled={confirming} className="h-9 rounded-md bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {confirming ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Add / Edit Variant Modal ──────────────────────────────────────────────────
function VariantModal({
  productId, variant, units, onDone, onClose,
}: {
  productId: number;
  variant?: ProductVariant | null;
  units: { id: number; name: string }[];
  onDone: () => void;
  onClose: () => void;
}) {
  const isEdit = !!variant;
  const basePrice = variant?.unit_prices?.find((u: any) => u.is_base) || variant?.unit_prices?.[0];

  const [sku, setSku] = useState(variant?.sku ?? "");
  const [stock, setStock] = useState(variant?.total_stock_count ?? 0);
  const [unitPrice, setUnitPrice] = useState((basePrice as any)?.unit_price?.value ?? 0);
  const [retailPrice, setRetailPrice] = useState((basePrice as any)?.retail_price?.value ?? 0);
  const [uomId] = useState((basePrice as any)?.uom_id ?? 1);
  const [unitPriceId] = useState((basePrice as any)?.id ?? undefined);
  const [isActive, setIsActive] = useState(variant?.is_active !== false);
  const [optionName, setOptionName] = useState(variant?.option_values?.[0]?.option_name?.en ?? "Size");
  const [optionValue, setOptionValue] = useState(variant?.option_values?.[0]?.name?.en ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        sku,
        total_stock_count: Number(stock),
        is_active: isActive,
        unit_prices: [{
          ...(unitPriceId ? { id: unitPriceId } : {}),
          uom_id: uomId,
          unit_price: Number(unitPrice),
          retail_price: Number(retailPrice),
          is_base: true,
        }],
      };
      if (!isEdit) {
        body.option_values = optionValue.trim()
          ? [{ name: { en: optionValue.trim() }, option_name: { en: optionName.trim() || "Size" } }]
          : [];
      }
      const url = isEdit
        ? `${API_BASE_URL}/products/${productId}/variants/${variant!.id}`
        : `${API_BASE_URL}/products/${productId}/variants`;
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Failed to save variant.");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save variant.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/30 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md rounded-lg border border-gray-300 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-300 px-5 py-4">
          <h3 className="font-semibold text-gray-900">{isEdit ? "Edit Variant" : "Add Variant"}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700"><FiX size={18} /></button>
        </div>
        <div className="space-y-3.5 p-5">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Option Name</label>
                <input value={optionName} onChange={(e) => setOptionName(e.target.value)} placeholder="e.g. Size" className={D.field} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Option Value</label>
                <input value={optionValue} onChange={(e) => setOptionValue(e.target.value)} placeholder="e.g. M" className={D.field} />
              </div>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">SKU</label>
            <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU-CODE" className={D.field} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Stock</label>
              <input type="number" min={0} value={stock} onChange={(e) => setStock(Number(e.target.value))} className={D.field} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Unit Cost</label>
              <input type="number" min={0} value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value))} className={D.field} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Retail Price</label>
              <input type="number" min={0} value={retailPrice} onChange={(e) => setRetailPrice(Number(e.target.value))} className={D.field} />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 select-none">
            <div onClick={() => setIsActive(!isActive)} className={`relative h-5 w-10 cursor-pointer rounded-full transition-colors ${isActive ? "bg-emerald-600" : "bg-gray-200"}`}>
              <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${isActive ? "translate-x-5" : "translate-x-0"}`} />
            </div>
            <span className="text-sm text-gray-700">{isActive ? "Active" : "Inactive"}</span>
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-300 px-5 py-4">
          <button onClick={onClose} className="h-9 rounded-md border border-gray-300 px-4 text-sm text-gray-700 hover:bg-gray-200">Cancel</button>
          <button onClick={() => void handleSave()} disabled={saving} className="h-9 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Add Variant"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [menuId, setMenuId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ msg: string; type: "ok" | "err" }>({ msg: "", type: "ok" });
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);

  // delete
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // variant modal
  const [variantModal, setVariantModal] = useState<{ productId: number; variant?: ProductVariant | null } | null>(null);
  const [deletingVariant, setDeletingVariant] = useState<{ productId: number; variantId: number; label: string } | null>(null);
  const [deletingVariantConfirming, setDeletingVariantConfirming] = useState(false);

  const showNotice = (msg: string, type: "ok" | "err" = "ok") => {
    setNotice({ msg, type });
    setTimeout(() => setNotice({ msg: "", type: "ok" }), 3000);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(currentPage), per_page: "15" });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`${API_BASE_URL}/products?${params}`);
      if (!res.ok) throw new Error("Could not load products.");
      const json = await res.json();
      const rows = Array.isArray(json.data) ? json.data : json.data?.data || [];
      const meta = json.meta || json.data?.meta || {};
      setProducts(rows);
      setPagination({
        current_page: Number(meta.current_page || 1),
        last_page: Number(meta.last_page || 1),
        per_page: Number(meta.per_page || 15),
        total: Number(meta.total ?? rows.length),
      });
      setSelectedIds((ids) => ids.filter((id) => rows.some((p: Product) => p.id === id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  useEffect(() => { void fetchProducts(); }, [fetchProducts]);

  const allSelected = products.length > 0 && products.every((p) => selectedIds.includes(p.id));
  const pageCount = pagination.last_page;
  const visibleRange = useMemo(() => {
    const from = pagination.total === 0 ? 0 : (pagination.current_page - 1) * pagination.per_page + 1;
    return { from, to: Math.min(pagination.current_page * pagination.per_page, pagination.total) };
  }, [pagination]);

  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/products/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.message || "Delete failed."); }
      setDeleteTarget(null);
      showNotice("Product deleted successfully.");
      await fetchProducts();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Delete failed.", "err");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteVariant = async () => {
    if (!deletingVariant) return;
    setDeletingVariantConfirming(true);
    try {
      const res = await fetch(`${API_BASE_URL}/products/${deletingVariant.productId}/variants/${deletingVariant.variantId}`, { method: "DELETE" });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.message || "Delete failed."); }
      setDeletingVariant(null);
      showNotice("Variant deleted.");
      await fetchProducts();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Delete failed.", "err");
      setDeletingVariant(null);
    } finally {
      setDeletingVariantConfirming(false);
    }
  };

  const toggleProductStatus = async (product: Product) => {
    setUpdatingStatusId(product.id);
    try {
      const res = await fetch(`${API_BASE_URL}/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: product.status, is_active: !product.is_active }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Status update failed.");
      setProducts((cur) => cur.map((item) => item.id === product.id ? { ...item, is_active: !product.is_active } : item));
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Status update failed.", "err");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-gray-200 bg-gray-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-gray-900">Products</h1>
          <p className="mt-0.5 text-sm text-gray-500">Manage your product catalog with full variant CRUD.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/products/new" className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">
            <FiPlus size={16} /> Add Product
          </Link>
        </div>
      </header>

      <div className="p-4 sm:p-6 lg:p-7">
        {notice.msg && (
          <div className={`mb-4 rounded-md border px-4 py-3 text-sm font-medium ${notice.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-700/50 bg-red-900/30 text-red-600"}`}>
            {notice.msg}
          </div>
        )}

        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-gray-500">{pagination.total.toLocaleString()} products</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput.trim()); setCurrentPage(1); }} className="relative">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={15} />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search products or SKU"
                  className="h-10 w-full rounded-md border border-gray-300 bg-gray-50 pl-9 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:w-60"
                />
              </form>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="h-10 rounded-md border border-gray-300 bg-gray-50 px-3 text-sm text-gray-800 outline-none focus:border-blue-500"
              >
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button onClick={() => void fetchProducts()} disabled={loading} className="flex h-10 w-10 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:bg-gray-200 disabled:opacity-50">
                <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="space-y-3 p-5">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-md bg-gray-200/50" />)}</div>
          ) : error ? (
            <div className="px-6 py-16 text-center">
              <FiAlertCircle size={24} className="mx-auto mb-3 text-red-600" />
              <p className="font-medium text-gray-800">Products could not be loaded</p>
              <p className="mt-1 text-sm text-gray-500">{error}</p>
              <button onClick={() => void fetchProducts()} className="mt-4 rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-200">Try again</button>
            </div>
          ) : products.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <FiBox size={30} className="mx-auto mb-3 text-gray-600" />
              <p className="font-medium text-gray-700">No products found</p>
              <p className="mt-1 text-sm text-gray-500">Try a different search or add your first product.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left">
                <thead className="border-b border-gray-200 bg-white text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="w-10 px-5 py-3.5">
                      <input type="checkbox" checked={allSelected} onChange={() => setSelectedIds(allSelected ? [] : products.map((p) => p.id))} className="h-4 w-4 rounded accent-blue-500" />
                    </th>
                    <th className="w-8 px-1 py-3.5" />
                    <th className="min-w-[320px] px-3 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {products.map((product) => {
                    const totalStock = (product.variants || []).reduce((t, v) => t + Number(v.total_stock_count || 0), 0);
                    const firstVariant = product.variants?.[0];
                    const isExpanded = expandedId === product.id;
                    return (
                      <ProductRow
                        key={product.id}
                        product={product}
                        totalStock={totalStock}
                        firstVariant={firstVariant}
                        isExpanded={isExpanded}
                        selected={selectedIds.includes(product.id)}
                        menuOpen={menuId === product.id}
                        statusUpdating={updatingStatusId === product.id}
                        onToggleExpanded={() => setExpandedId(isExpanded ? null : product.id)}
                        onSelect={() => setSelectedIds((ids) => ids.includes(product.id) ? ids.filter((id) => id !== product.id) : [...ids, product.id])}
                        onMenu={() => setMenuId(menuId === product.id ? null : product.id)}
                        onToggleStatus={() => void toggleProductStatus(product)}
                        onDelete={() => { setMenuId(null); setDeleteTarget({ id: product.id, name: product.name?.en || "this product" }); }}
                        onAddVariant={() => { setMenuId(null); setVariantModal({ productId: product.id, variant: null }); }}
                        onEditVariant={(v) => setVariantModal({ productId: product.id, variant: v })}
                        onDeleteVariant={(v) => setDeletingVariant({ productId: product.id, variantId: v.id, label: variantLabel(v) })}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && products.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">Showing {visibleRange.from}–{visibleRange.to} of {pagination.total}</p>
              <div className="flex items-center gap-1">
                <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:bg-gray-200 disabled:opacity-40"><FiChevronLeft size={15} /></button>
                {Array.from({ length: Math.min(pageCount, 5) }, (_, i) => {
                  let page = i + 1;
                  if (pageCount > 5 && currentPage > 3) page = Math.min(pageCount - 4, currentPage - 2) + i;
                  return <button key={page} onClick={() => setCurrentPage(page)} className={`h-8 min-w-8 rounded-md px-2 text-sm font-medium ${currentPage === page ? "bg-blue-600 text-white" : "border border-gray-200 text-gray-400 hover:bg-gray-200"}`}>{page}</button>;
                })}
                <button onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount} className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:bg-gray-200 disabled:opacity-40"><FiChevronRight size={15} /></button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Delete product confirm */}
      {deleteTarget && (
        <DeleteConfirmModal
          title="Delete Product"
          message={`"${deleteTarget.name}" and all its variants will be permanently deleted. This cannot be undone.`}
          onConfirm={() => void handleDeleteProduct()}
          onCancel={() => setDeleteTarget(null)}
          confirming={deleting}
        />
      )}

      {/* Delete variant confirm */}
      {deletingVariant && (
        <DeleteConfirmModal
          title="Delete Variant"
          message={`Variant "${deletingVariant.label}" will be permanently deleted.`}
          onConfirm={() => void handleDeleteVariant()}
          onCancel={() => setDeletingVariant(null)}
          confirming={deletingVariantConfirming}
        />
      )}

      {/* Add / Edit variant modal */}
      {variantModal && (
        <VariantModal
          productId={variantModal.productId}
          variant={variantModal.variant}
          units={[]}
          onDone={async () => { setVariantModal(null); showNotice("Variant saved."); await fetchProducts(); }}
          onClose={() => setVariantModal(null)}
        />
      )}
    </div>
  );
}

// ── Product row ───────────────────────────────────────────────────────────────
function ProductRow({
  product, totalStock, firstVariant, isExpanded, selected, menuOpen,
  statusUpdating, onToggleExpanded, onSelect, onMenu, onToggleStatus,
  onDelete, onAddVariant, onEditVariant, onDeleteVariant,
}: {
  product: Product;
  totalStock: number;
  firstVariant?: ProductVariant;
  isExpanded: boolean;
  selected: boolean;
  menuOpen: boolean;
  statusUpdating: boolean;
  onToggleExpanded: () => void;
  onSelect: () => void;
  onMenu: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
  onAddVariant: () => void;
  onEditVariant: (v: ProductVariant) => void;
  onDeleteVariant: (v: ProductVariant) => void;
}) {
  const name = product.name?.en || "Untitled";
  const firstPrice = firstVariant?.current_pricing?.retail_price || firstVariant?.current_pricing?.unit_price;

  return (
    <>
      <tr className={`align-middle transition-colors hover:bg-gray-100 ${isExpanded ? "bg-white" : ""}`}>
        <td className="px-5 py-3.5">
          <input type="checkbox" checked={selected} onChange={onSelect} className="h-4 w-4 rounded accent-blue-500" />
        </td>
        <td className="px-1 py-3.5">
          <button onClick={onToggleExpanded} className="flex h-7 w-7 items-center justify-center rounded text-gray-500 hover:bg-gray-200">
            <FiChevronRight size={15} className={`transition-transform ${isExpanded ? "rotate-90" : ""}`} />
          </button>
        </td>
        <td className="px-3 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-300 bg-white">
              {product.thumbnail ? <Image src={product.thumbnail} alt="" fill unoptimized sizes="44px" className="object-cover" /> : <FiPackage size={18} className="text-gray-600" />}
            </div>
            <div className="min-w-0">
              <p className="max-w-[300px] truncate text-sm font-semibold text-gray-800">{name}</p>
              <p className="mt-0.5 truncate font-mono text-xs text-gray-500">SKU: {firstVariant?.sku || "—"}</p>
              <span className="mt-1 inline-flex rounded border border-gray-300 bg-gray-200/50 px-1.5 py-0.5 text-[11px] text-gray-500">
                {product.variants?.length ?? 0} variant{product.variants?.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </td>
        <td className="px-4 py-3.5 text-sm text-gray-500">{product.category?.name?.en || "—"}</td>
        <td className="px-4 py-3.5">
          <span className="font-semibold text-gray-800">{totalStock.toLocaleString()}</span>
          <span className="ml-1 text-xs text-gray-500">pcs</span>
          <div className="mt-1"><StockBadge stock={totalStock} /></div>
        </td>
        <td className="px-4 py-3.5 text-sm font-semibold text-gray-800">{money(firstPrice)}</td>
        <td className="px-4 py-3.5">
          <div className="space-y-1.5">
            <StatusBadge product={product} />
            <button
              role="switch" aria-checked={product.is_active}
              disabled={statusUpdating}
              onClick={onToggleStatus}
              className={`relative flex h-5 w-10 items-center rounded-full p-0.5 transition disabled:opacity-50 ${product.is_active ? "bg-emerald-600" : "bg-gray-200"}`}
            >
              <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${product.is_active ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>
        </td>
        <td className="px-4 py-3.5 text-right">
          <div className="relative inline-flex gap-1.5">
            <Link href={`/admin/products/${product.id}`} className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:border-blue-600/50 hover:text-blue-400">
              <FiEdit2 size={14} />
            </Link>
            <button onClick={onMenu} className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:bg-gray-200">
              <FiMoreVertical size={14} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-30 w-48 rounded-md border border-gray-300 bg-white py-1 shadow-xl">
                <button onClick={onAddVariant} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-200">
                  <FiPlus size={14} className="text-gray-500" /> Add Variant
                </button>
                <div className="my-1 border-t border-gray-300" />
                <button onClick={onDelete} className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 hover:bg-red-900/20">
                  <FiTrash2 size={14} /> Delete Product
                </button>
              </div>
            )}
          </div>
        </td>
      </tr>

      {/* Expanded variant panel */}
      {isExpanded && (
        <tr>
          <td colSpan={8} className="bg-gray-100/80 px-4 py-4 sm:px-8">
            <div className="rounded-lg border border-gray-200 bg-white">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                <h4 className="text-sm font-semibold text-gray-800">Variants ({product.variants?.length ?? 0})</h4>
                <button onClick={onAddVariant} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-gray-200/50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">
                  <FiPlus size={12} /> Add Variant
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-gray-200 bg-white text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Variant</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Retail Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(product.variants || []).map((v) => {
                      const basePrice = v.unit_prices?.find((u: any) => u.is_base) || v.unit_prices?.[0];
                      const rp = (basePrice as any)?.retail_price?.value ?? 0;
                      return (
                        <tr key={v.id} className="hover:bg-gray-100">
                          <td className="px-4 py-3 font-medium text-gray-700">{variantLabel(v)}</td>
                          <td className="px-4 py-3"><span className="rounded bg-gray-200/60 px-2 py-0.5 font-mono text-xs text-gray-500">{v.sku || "—"}</span></td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-gray-700">{v.total_stock_count ?? 0}</span>
                            <span className="ml-1 text-xs text-gray-500">pcs</span>
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-700">{rp ? `৳${rp.toLocaleString()}` : money(v.current_pricing?.retail_price)}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex rounded border px-2 py-0.5 text-xs ${v.is_active !== false ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-400"}`}>
                              {v.is_active !== false ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button onClick={() => onEditVariant(v)} className="flex h-7 w-7 items-center justify-center rounded border border-gray-200 text-gray-400 hover:border-blue-600/50 hover:text-blue-400">
                                <FiEdit2 size={12} />
                              </button>
                              <button onClick={() => onDeleteVariant(v)} className="flex h-7 w-7 items-center justify-center rounded border border-gray-200 text-gray-400 hover:border-red-600/50 hover:text-red-600">
                                <FiTrash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {!product.variants?.length && (
                      <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500">No variants yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
