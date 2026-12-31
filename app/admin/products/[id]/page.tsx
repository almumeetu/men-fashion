"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { FiPackage, FiRefreshCw } from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";
import ProductForm, { type ProductFormInitialData, type ApiVariant } from "@/components/admin/ProductForm";

export default function ProductEditPage() {
  const params = useParams();
  const productId = params?.id as string;

  const [data, setData] = useState<ProductFormInitialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const load = async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`);
      if (!res.ok) throw new Error("Product not found");
      const json = await res.json();
      const p = json.data;
      setData({
        id: p.id,
        name: p.name?.en ?? "",
        description: p.description?.en ?? "",
        status: p.status ?? "published",
        is_active: p.is_active !== false,
        thumbnail: p.thumbnail,
        media: p.media ?? [],
        variants: p.variants ?? [],
        category: p.category,
      });
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [productId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-white" />
        ))}
      </div>
    );
  }

  if (fetchError || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-10">
        <div className="text-center">
          <FiPackage size={40} className="mx-auto mb-4 text-gray-600" />
          <p className="font-medium text-gray-700 mb-4">{fetchError || "Product not found"}</p>
          <button
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <FiRefreshCw size={14} /> Try Again
          </button>
        </div>
      </div>
    );
  }

  return <ProductForm mode="edit" productId={productId} initialData={data} />;
}
