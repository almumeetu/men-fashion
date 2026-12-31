"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowLeft,
  FiSave,
  FiPackage,
  FiTag,
  FiLayers,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface OptionValue {
  id: number;
  name: { en: string };
  option_name: { en: string };
}

interface UnitPrice {
  id: number;
  uom_id: number;
  unit_price: { value: number; currency_code: string };
  retail_price: { value: number; currency_code: string };
  is_base: boolean;
}

interface Variant {
  id: number;
  sku: string;
  total_stock_count: number;
  purchasable: string;
  is_active: boolean;
  current_pricing: { id: number; unit_price: string; retail_price: string };
  unit_prices: UnitPrice[];
  option_values: OptionValue[];
  media: { original_url: string }[];
}

interface Product {
  id: number;
  name: { en: string };
  description: { en: string };
  thumbnail: string;
  status: string;
  is_active: boolean;
  media: { original_url: string; collection_name: string; order_column: number }[];
  variants: Variant[];
  category?: { name: { en: string } };
}

interface VariantEdit {
  id: number;
  sku: string;
  total_stock_count: number;
  is_active: boolean;
  unit_price: number;
  retail_price: number;
  unit_price_id: number;
  saving: boolean;
  saved: boolean;
  error: string;
}

interface SaveState {
  saving: boolean;
  saved: boolean;
  error: string;
}

function getOptionLabel(variant: Variant) {
  if (!variant.option_values.length) return "Default";
  return variant.option_values
    .map((o) => `${o.option_name.en}: ${o.name.en}`)
    .join(" / ");
}

function Alert({ type, message }: { type: "success" | "error"; message: string }) {
  if (!message) return null;
  return (
    <div
      className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium ${
        type === "success"
          ? "bg-green-50 text-green-700 border border-green-200"
          : "bg-red-50 text-red-700 border border-red-200"
      }`}
    >
      {type === "success" ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
      {message}
    </div>
  );
}

export default function ProductEditPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params?.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [nameEn, setNameEn] = useState("");
  const [descEn, setDescEn] = useState("");
  const [status, setProductStatus] = useState("published");
  const [isActive, setIsActive] = useState(true);
  const [productSave, setProductSave] = useState<SaveState>({
    saving: false,
    saved: false,
    error: "",
  });

  const [variantEdits, setVariantEdits] = useState<VariantEdit[]>([]);

  const fetchProduct = async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`);
      if (!res.ok) throw new Error("Product not found");
      const json = await res.json();
      const p: Product = json.data;
      setProduct(p);
      setNameEn(p.name?.en || "");
      setDescEn(p.description?.en || "");
      setProductStatus(p.status || "published");
      setIsActive(p.is_active !== false);

      setVariantEdits(
        p.variants.map((v) => {
          const basePrice = v.unit_prices?.find((up) => up.is_base) || v.unit_prices?.[0];
          return {
            id: v.id,
            sku: v.sku || "",
            total_stock_count: v.total_stock_count ?? 0,
            is_active: v.is_active !== false,
            unit_price: basePrice?.unit_price?.value ?? 0,
            retail_price: basePrice?.retail_price?.value ?? 0,
            unit_price_id: basePrice?.id ?? 0,
            saving: false,
            saved: false,
            error: "",
          };
        })
      );
    } catch (err: any) {
      setFetchError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) fetchProduct();
  }, [productId]);

  const updateVariantField = (id: number, field: keyof VariantEdit, value: any) => {
    setVariantEdits((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value, saved: false, error: "" } : v))
    );
  };

  const handleSaveProduct = async () => {
    setProductSave({ saving: true, saved: false, error: "" });
    try {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: { en: nameEn },
          description: { en: descEn },
          status,
          is_active: isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Update failed");
      setProductSave({ saving: false, saved: true, error: "" });
      setTimeout(() => setProductSave((s) => ({ ...s, saved: false })), 3000);
    } catch (err: any) {
      setProductSave({ saving: false, saved: false, error: err.message || "Update failed" });
    }
  };

  const handleSaveVariant = async (variantId: number) => {
    const edit = variantEdits.find((v) => v.id === variantId);
    if (!edit) return;

    setVariantEdits((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, saving: true, error: "" } : v))
    );

    try {
      const res = await fetch(
        `${API_BASE_URL}/products/${productId}/variants/${variantId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sku: edit.sku,
            total_stock_count: Number(edit.total_stock_count),
            is_active: edit.is_active,
            unit_prices: [
              {
                id: edit.unit_price_id || undefined,
                uom_id: 1,
                unit_price: edit.unit_price,
                retail_price: edit.retail_price,
                is_base: true,
              },
            ],
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Variant update failed");

      setVariantEdits((prev) =>
        prev.map((v) =>
          v.id === variantId ? { ...v, saving: false, saved: true, error: "" } : v
        )
      );
      setTimeout(() =>
        setVariantEdits((prev) =>
          prev.map((v) => (v.id === variantId ? { ...v, saved: false } : v))
        ),
        3000
      );
    } catch (err: any) {
      setVariantEdits((prev) =>
        prev.map((v) =>
          v.id === variantId
            ? { ...v, saving: false, error: err.message || "Failed" }
            : v
        )
      );
    }
  };

  const productImages =
    product?.media?.filter((m) => m.collection_name === "images") || [];

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-gray-100">
        <AdminSidebar />

        <main className="flex-1 md:ml-56 pt-16 md:pt-0">
          <div className="px-4 md:px-6 py-6 max-w-5xl mx-auto">
            {/* Back nav */}
            <div className="flex items-center gap-4 mb-6">
              <button
                onClick={() => router.back()}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition"
              >
                <FiArrowLeft size={16} />
                Back
              </button>
              <div className="h-5 w-px bg-gray-300" />
              <Link
                href="/admin/products"
                className="text-sm text-orange-500 hover:text-orange-600"
              >
                Products
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white rounded-xl h-32 animate-pulse" />
                ))}
              </div>
            ) : fetchError ? (
              <div className="bg-white rounded-xl p-10 text-center shadow-sm">
                <p className="text-red-500 font-medium mb-4">{fetchError}</p>
                <button
                  onClick={fetchProduct}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition flex items-center gap-2 mx-auto"
                >
                  <FiRefreshCw size={14} /> Try Again
                </button>
              </div>
            ) : product ? (
              <div className="space-y-5">
                {/* Header Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 relative">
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
                          <FiPackage className="text-gray-300" size={24} />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-0.5">ID: {product.id}</p>
                      <h1 className="text-lg font-bold text-gray-800 leading-snug">
                        {product.name.en}
                      </h1>
                      <p className="text-sm text-gray-400 mt-1">
                        {product.variants.length} variant(s) ·{" "}
                        {product.category?.name?.en || "Uncategorized"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Product Info Edit */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                    <FiTag className="text-orange-500" size={16} />
                    <h2 className="font-semibold text-gray-700 text-sm">Edit Product Info</h2>
                  </div>
                  <div className="p-5 space-y-4">
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1.5">
                        Product Name
                      </label>
                      <input
                        type="text"
                        value={nameEn}
                        onChange={(e) => setNameEn(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                        placeholder="Enter product name"
                      />
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1.5">
                        Description
                      </label>
                      <textarea
                        value={descEn}
                        onChange={(e) => setDescEn(e.target.value)}
                        rows={4}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent resize-y"
                        placeholder="Enter product description"
                      />
                    </div>

                    {/* Status + Active */}
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-500 mb-1.5">
                          Status
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setProductStatus(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent bg-white"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-0.5">
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                          <div
                            onClick={() => setIsActive(!isActive)}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                              isActive ? "bg-orange-500" : "bg-gray-300"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                                isActive ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </div>
                          <span className="text-sm text-gray-600">
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Image preview */}
                    {productImages.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1.5">
                          Images (preview)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {productImages.map((img, i) => (
                            <div
                              key={i}
                              className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 relative border border-gray-200"
                            >
                              <Image
                                src={img.original_url}
                                alt={`image-${i}`}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-gray-400 mt-1.5">
                          To change images, use the backend portal.
                        </p>
                      </div>
                    )}

                    {productSave.saved && (
                      <Alert type="success" message="Product updated successfully!" />
                    )}
                    {productSave.error && (
                      <Alert type="error" message={productSave.error} />
                    )}

                    <button
                      onClick={handleSaveProduct}
                      disabled={productSave.saving}
                      className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white rounded-lg text-sm font-medium transition"
                    >
                      {productSave.saving ? (
                        <FiRefreshCw size={14} className="animate-spin" />
                      ) : (
                        <FiSave size={14} />
                      )}
                      {productSave.saving ? "Saving..." : "Save Product"}
                    </button>
                  </div>
                </div>

                {/* Variants */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                    <FiLayers className="text-orange-500" size={16} />
                    <h2 className="font-semibold text-gray-700 text-sm">
                      Edit Variants ({product.variants.length})
                    </h2>
                  </div>

                  <div className="divide-y divide-gray-50">
                    {variantEdits.map((edit, idx) => {
                      const originalVariant = product.variants.find((v) => v.id === edit.id);
                      const optionLabel = originalVariant
                        ? getOptionLabel(originalVariant)
                        : `Variant ${idx + 1}`;

                      return (
                        <div key={edit.id} className="p-5">
                          {/* Variant Header */}
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <p className="text-sm font-semibold text-gray-800">{optionLabel}</p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                SKU: {edit.sku || "—"} · ID: {edit.id}
                              </p>
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <div
                                onClick={() =>
                                  updateVariantField(edit.id, "is_active", !edit.is_active)
                                }
                                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                                  edit.is_active ? "bg-green-500" : "bg-gray-300"
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                                    edit.is_active ? "translate-x-5" : "translate-x-0"
                                  }`}
                                />
                              </div>
                              <span className="text-xs text-gray-500">
                                {edit.is_active ? "Active" : "Inactive"}
                              </span>
                            </label>
                          </div>

                          {/* Fields */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                Stock Qty
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={edit.total_stock_count}
                                onChange={(e) =>
                                  updateVariantField(
                                    edit.id,
                                    "total_stock_count",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                Selling Price (BDT)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={edit.unit_price}
                                onChange={(e) =>
                                  updateVariantField(
                                    edit.id,
                                    "unit_price",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                Retail / MRP (BDT)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={edit.retail_price}
                                onChange={(e) =>
                                  updateVariantField(
                                    edit.id,
                                    "retail_price",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                SKU Code
                              </label>
                              <input
                                type="text"
                                value={edit.sku}
                                onChange={(e) =>
                                  updateVariantField(edit.id, "sku", e.target.value)
                                }
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                              />
                            </div>
                          </div>

                          {/* Option tags */}
                          {originalVariant?.option_values &&
                            originalVariant.option_values.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-3">
                                {originalVariant.option_values.map((ov) => (
                                  <span
                                    key={ov.id}
                                    className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium"
                                  >
                                    {ov.option_name.en}: {ov.name.en}
                                  </span>
                                ))}
                              </div>
                            )}

                          {edit.saved && (
                            <div className="mb-3">
                              <Alert type="success" message="Variant updated successfully!" />
                            </div>
                          )}
                          {edit.error && (
                            <div className="mb-3">
                              <Alert type="error" message={edit.error} />
                            </div>
                          )}

                          <button
                            onClick={() => handleSaveVariant(edit.id)}
                            disabled={edit.saving}
                            className="flex items-center gap-2 px-4 py-2 bg-orange-50 hover:bg-orange-100 disabled:opacity-60 text-orange-600 border border-orange-200 rounded-lg text-xs font-medium transition"
                          >
                            {edit.saving ? (
                              <FiRefreshCw size={12} className="animate-spin" />
                            ) : (
                              <FiSave size={12} />
                            )}
                            {edit.saving ? "Saving..." : "Save Variant"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </AdminGuard>
  );
}
