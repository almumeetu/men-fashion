"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiImage,
  FiPlus,
  FiTrash2,
  FiUploadCloud,
  FiX,
  FiRefreshCw,
  FiSave,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SelectOption {
  id: number | string;
  label: string;
}

export interface VariantDraft {
  label: string;
  sku: string;
  stock: number;
  cost: string;
  retail: string;
}

/** Full variant from the API (edit mode) */
export interface ApiVariant {
  id: number;
  sku: string;
  total_stock_count: number;
  purchasable: string;
  is_active: boolean;
  current_pricing: { id: number; unit_price: string; retail_price: string };
  unit_prices: {
    id: number;
    uom_id: number;
    unit_price: { value: number; currency_code: string };
    retail_price: { value: number; currency_code: string };
    is_base: boolean;
  }[];
  option_values: { id: number; name: { en: string }; option_name: { en: string } }[];
  media: { original_url: string }[];
}

/** Editable state for each variant in edit mode */
export interface VariantEdit {
  id: number;
  sku: string;
  total_stock_count: number;
  is_active: boolean;
  unit_price: number;
  retail_price: number;
  uom_id: number;
  unit_price_id: number;
  saving: boolean;
  saved: boolean;
  error: string;
}

export interface ProductFormInitialData {
  id?: number;
  name?: string;
  description?: string;
  status?: string;
  is_active?: boolean;
  thumbnail?: string;
  media?: { original_url: string; collection_name: string; order_column: number }[];
  variants?: ApiVariant[];
  category?: { name: { en: string } };
}

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  initialData?: ProductFormInitialData;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function collectionFromResponse(json: unknown): unknown[] {
  if (Array.isArray((json as { data?: unknown })?.data)) return (json as { data: unknown[] }).data;
  if (Array.isArray((json as { data?: { data?: unknown } })?.data?.data)) return (json as { data: { data: unknown[] } }).data.data;
  if (Array.isArray(json)) return json as unknown[];
  return [];
}

function nameOf(item: Record<string, unknown>): string {
  return (
    (item?.name as { en?: string })?.en ||
    (typeof item?.name === "string" ? item.name : "") ||
    (typeof item?.title === "string" ? item.title : "") ||
    (typeof item?.code === "string" ? item.code : "") ||
    `Option ${item?.id ?? ""}`
  );
}

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function getOptionLabel(variant: ApiVariant) {
  if (!variant.option_values.length) return "Default";
  return variant.option_values.map((o) => `${o.option_name.en}: ${o.name.en}`).join(" / ");
}

// ─── Dark-themed sub-components ───────────────────────────────────────────────

const D = {
  field: "h-11 w-full rounded-md border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200",
  label: "mb-1.5 block text-sm font-medium text-gray-700",
  section: "rounded-lg border border-gray-200 bg-white/60 p-5 shadow-sm sm:p-7",
  sectionTitle: "text-lg font-semibold text-gray-900",
  sectionSub: "mb-6 mt-0.5 text-sm text-gray-500",
};

function Alert({ type, message }: { type: "success" | "error"; message: string }) {
  if (!message) return null;
  return (
    <div
      className={`flex items-center gap-2 rounded-md border px-4 py-3 text-sm font-medium ${
        type === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-red-700/50 bg-red-900/30 text-red-400"
      }`}
    >
      {type === "success" ? <FiCheckCircle size={15} /> : <FiX size={15} />}
      {message}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProductForm({ mode, productId, initialData }: ProductFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  // ── General fields
  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(() => slugify(initialData?.name ?? ""));
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState(initialData?.status ?? "published");
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [unitId, setUnitId] = useState("1");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [purchaseOrderReturnable, setPurchaseOrderReturnable] = useState(false);
  const [includeStock, setIncludeStock] = useState(true);

  // ── Media
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);

  // ── Variant mode (create only)
  const [variantProduct, setVariantProduct] = useState(false);
  const [skuMode, setSkuMode] = useState("manual");
  const [sku, setSku] = useState("");
  const [additionalSkus, setAdditionalSkus] = useState<string[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [supplierPrice, setSupplierPrice] = useState("");
  const [currentInventory, setCurrentInventory] = useState("0");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [markup, setMarkup] = useState("");
  const [variantOptionName, setVariantOptionName] = useState("Size");
  const [variantOptions, setVariantOptions] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([]);

  // ── Edit mode — per-variant edits
  const [variantEdits, setVariantEdits] = useState<VariantEdit[]>(() =>
    (initialData?.variants ?? []).map((v) => {
      const basePrice = v.unit_prices?.find((up) => up.is_base) || v.unit_prices?.[0];
      return {
        id: v.id,
        sku: v.sku || "",
        total_stock_count: v.total_stock_count ?? 0,
        is_active: v.is_active !== false,
        unit_price: basePrice?.unit_price?.value ?? 0,
        retail_price: basePrice?.retail_price?.value ?? 0,
        uom_id: basePrice?.uom_id ?? 1,
        unit_price_id: basePrice?.id ?? 0,
        saving: false,
        saved: false,
        error: "",
      };
    })
  );

  // ── Remote options
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [units, setUnits] = useState<SelectOption[]>([]);
  const [suppliers, setSuppliers] = useState<SelectOption[]>([]);
  const [tagOptions, setTagOptions] = useState<SelectOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // ── Form state
  const [saving, setSaving] = useState(false);
  const [productSave, setProductSave] = useState({ saving: false, saved: false, error: "" });
  const [formError, setFormError] = useState("");

  // ── Load remote options
  useEffect(() => {
    let active = true;
    const load = async () => {
      const resources = ["brands", "categories", "units", "suppliers", "tags"];
      const responses = await Promise.allSettled(
        resources.map(async (resource) => {
          const res = await fetch(`${API_BASE_URL}/${resource}?per_page=100`);
          if (!res.ok) throw new Error(`Could not load ${resource}`);
          return collectionFromResponse(await res.json());
        })
      );
      if (!active) return;
      const lists = responses.map((r) => (r.status === "fulfilled" ? r.value : []));
      setBrands((lists[0] as Record<string, unknown>[]).map((item) => ({ id: item.id as number, label: nameOf(item) })));
      setCategories((lists[1] as Record<string, unknown>[]).map((item) => ({ id: item.id as number, label: nameOf(item) })));
      setUnits((lists[2] as Record<string, unknown>[]).map((item) => ({ id: item.id as number, label: nameOf(item) })));
      setSuppliers((lists[3] as Record<string, unknown>[]).map((item) => ({ id: item.id as number, label: nameOf(item) })));
      setTagOptions((lists[4] as Record<string, unknown>[]).map((item) => ({ id: item.id as number, label: nameOf(item) })));
      setLoadingOptions(false);
    };
    void load();
    return () => { active = false; };
  }, []);

  // ── Media previews
  useEffect(() => {
    const urls = mediaFiles.map((f) => URL.createObjectURL(f));
    setMediaPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [mediaFiles]);

  // ── Markup auto-calc
  useEffect(() => {
    const c = Number(unitCost);
    const r = Number(retailPrice);
    if (c > 0 && r > 0) setMarkup((((r - c) / c) * 100).toFixed(2));
    else setMarkup("");
  }, [unitCost, retailPrice]);

  const estimatedStock = useMemo(
    () =>
      variantProduct
        ? variants.reduce((t, v) => t + Number(v.stock || 0), 0)
        : Number(currentInventory || 0),
    [variantProduct, variants, currentInventory]
  );

  const updateName = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const addVariantRows = () => {
    const values = variantOptions.split(",").map((v) => v.trim()).filter(Boolean);
    if (!values.length) return;
    const prefix = slugify(name).replace(/-/g, "").toUpperCase().slice(0, 8) || "PRODUCT";
    setVariants(
      values.map((label) => ({
        label,
        sku: `${prefix}-${slugify(label).toUpperCase()}`,
        stock: 0,
        cost: unitCost,
        retail: retailPrice,
      }))
    );
  };

  const updateVariant = (index: number, field: keyof VariantDraft, value: string | number) => {
    setVariants((cur) => cur.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  };

  const updateVariantEdit = (id: number, field: keyof VariantEdit, value: unknown) => {
    setVariantEdits((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value, saved: false, error: "" } : v))
    );
  };

  // ── Save product info (edit mode)
  const handleSaveProductInfo = async () => {
    setProductSave({ saving: true, saved: false, error: "" });
    try {
      const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: { en: name },
          description: { en: description },
          status,
          is_active: isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Update failed");
      setProductSave({ saving: false, saved: true, error: "" });
      setTimeout(() => setProductSave((s) => ({ ...s, saved: false })), 3000);
    } catch (err) {
      setProductSave({ saving: false, saved: false, error: err instanceof Error ? err.message : "Update failed" });
    }
  };

  // ── Save a single variant (edit mode)
  const handleSaveVariant = async (variantId: number) => {
    const edit = variantEdits.find((v) => v.id === variantId);
    if (!edit) return;
    setVariantEdits((prev) => prev.map((v) => (v.id === variantId ? { ...v, saving: true, error: "" } : v)));
    try {
      const res = await fetch(`${API_BASE_URL}/products/${productId}/variants/${variantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: edit.sku,
          total_stock_count: Number(edit.total_stock_count),
          is_active: edit.is_active,
          unit_prices: [{
            id: edit.unit_price_id || undefined,
            uom_id: edit.uom_id,
            unit_price: edit.unit_price,
            retail_price: edit.retail_price,
            is_base: true,
          }],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Variant update failed");
      setVariantEdits((prev) => prev.map((v) => (v.id === variantId ? { ...v, saving: false, saved: true, error: "" } : v)));
      setTimeout(() => setVariantEdits((prev) => prev.map((v) => (v.id === variantId ? { ...v, saved: false } : v))), 3000);
    } catch (err) {
      setVariantEdits((prev) => prev.map((v) =>
        v.id === variantId ? { ...v, saving: false, error: err instanceof Error ? err.message : "Failed" } : v
      ));
    }
  };

  // ── Create product (new mode)
  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    if (!name.trim()) return setFormError("Product name is required.");
    if (!slug.trim()) return setFormError("Product slug is required.");
    if (variantProduct && variants.length === 0) return setFormError("Add at least one variant before saving.");
    setSaving(true);

    const primarySku = skuMode === "automatic" ? slugify(name).toUpperCase() : sku.trim();
    const productVariants: Record<string, unknown>[] = variantProduct
      ? variants.map((v) => ({
          sku: v.sku,
          is_active: true,
          total_stock_count: includeStock ? Number(v.stock || 0) : 0,
          option_values: [{ name: { en: v.label }, option_name: { en: variantOptionName.trim() || "Size" } }],
          unit_prices: [{ uom_id: Number(unitId || 1), unit_price: Number(v.cost || unitCost || 0), retail_price: Number(v.retail || retailPrice || 0), is_base: true }],
        }))
      : [{
          sku: primarySku,
          is_active: true,
          total_stock_count: includeStock ? Number(currentInventory || 0) : 0,
          unit_prices: [{ uom_id: Number(unitId || 1), unit_price: Number(unitCost || supplierPrice || 0), retail_price: Number(retailPrice || 0), is_base: true }],
        }];

    const payload = {
      name: { en: name.trim() },
      slug: slug.trim(),
      status,
      is_active: status === "published",
      description: { en: description.trim() },
      brand_id: brandId ? Number(brandId) : undefined,
      category_id: categoryId ? Number(categoryId) : undefined,
      tags: tags.map(Number),
      uom_id: Number(unitId || 1),
      include_stock: includeStock,
      purchase_order_returnable: purchaseOrderReturnable,
      supplier_id: supplierId ? Number(supplierId) : undefined,
      supplier_price: supplierPrice ? Number(supplierPrice) : undefined,
      purchase_date: purchaseDate || undefined,
      alternate_skus: [primarySku, ...additionalSkus].map((c) => c.trim()).filter(Boolean),
      variants: productVariants,
    };

    try {
      let response: Response;
      if (mediaFiles.length > 0) {
        const form = new FormData();
        form.set("name[en]", payload.name.en);
        form.set("slug", payload.slug);
        form.set("status", payload.status);
        form.set("is_active", String(payload.is_active));
        form.set("description[en]", payload.description.en);
        if (payload.brand_id) form.set("brand_id", String(payload.brand_id));
        if (payload.category_id) form.set("category_id", String(payload.category_id));
        form.set("uom_id", String(payload.uom_id));
        form.set("include_stock", String(payload.include_stock));
        form.set("purchase_order_returnable", String(payload.purchase_order_returnable));
        if (payload.supplier_id) form.set("supplier_id", String(payload.supplier_id));
        if (payload.supplier_price !== undefined) form.set("supplier_price", String(payload.supplier_price));
        if (payload.purchase_date) form.set("purchase_date", payload.purchase_date);
        payload.alternate_skus.forEach((code, i) => form.set(`alternate_skus[${i}]`, code));
        payload.tags.forEach((tag, i) => form.set(`tags[${i}]`, String(tag)));
        productVariants.forEach((v, i) => {
          form.set(`variants[${i}][sku]`, String(v.sku));
          form.set(`variants[${i}][is_active]`, String(v.is_active));
          form.set(`variants[${i}][total_stock_count]`, String(v.total_stock_count));
          (v.option_values as { name: { en: string }; option_name: { en: string } }[] | undefined)?.forEach((o, oi) => {
            form.set(`variants[${i}][option_values][${oi}][name][en]`, o.name.en);
            form.set(`variants[${i}][option_values][${oi}][option_name][en]`, o.option_name.en);
          });
          (v.unit_prices as { uom_id: number; unit_price: number; retail_price: number; is_base: boolean }[]).forEach((p, pi) => {
            form.set(`variants[${i}][unit_prices][${pi}][uom_id]`, String(p.uom_id));
            form.set(`variants[${i}][unit_prices][${pi}][unit_price]`, String(p.unit_price));
            form.set(`variants[${i}][unit_prices][${pi}][retail_price]`, String(p.retail_price));
            form.set(`variants[${i}][unit_prices][${pi}][is_base]`, String(p.is_base));
          });
        });
        mediaFiles.forEach((f) => form.append("media[]", f));
        response = await fetch(`${API_BASE_URL}/products`, { method: "POST", body: form });
      } else {
        response = await fetch(`${API_BASE_URL}/products`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || json.errors?.name?.[0] || "Product could not be saved.");
      router.push("/admin/products");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Product could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const productImages = (initialData?.media ?? []).filter((m) => m.collection_name === "images");

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════

  return (
    <div className="min-h-screen pb-10">
      {/* ── Page Header ── */}
      <header className="sticky top-0 z-20 flex flex-col gap-4 border-b border-gray-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-gray-900">
            {isEdit ? "Edit Product" : "Add Product"}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {isEdit
              ? `Editing: ${initialData?.name ?? "product"}`
              : "Add, view and edit your products all in one place."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-gray-300 px-3.5 text-sm font-medium text-gray-700 hover:bg-white"
          >
            <FiArrowLeft size={15} /> Back
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/products")}
            className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-white"
          >
            Cancel
          </button>
          {isEdit ? (
            <button
              type="button"
              onClick={() => void handleSaveProductInfo()}
              disabled={productSave.saving}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {productSave.saving ? <FiRefreshCw size={15} className="animate-spin" /> : <FiSave size={15} />}
              {productSave.saving ? "Saving…" : "Save Changes"}
            </button>
          ) : (
            <button
              form="product-form"
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              <FiCheckCircle size={15} />
              {saving ? "Saving…" : "Save Product"}
            </button>
          )}
        </div>
      </header>

      <form
        id="product-form"
        onSubmit={(e) => void handleCreate(e)}
        className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-6 lg:p-8"
      >
        {formError && (
          <div role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <FiX className="mt-0.5 shrink-0" />{formError}
          </div>
        )}

        {/* ── General Info ── */}
        <section className={D.section}>
          <h2 className={D.sectionTitle}>General Info</h2>
          <p className={D.sectionSub}>Add general information for this product.</p>
          <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={D.label} htmlFor="product-name">Name <span className="text-red-400">*</span></label>
              <input id="product-name" required value={name} onChange={(e) => updateName(e.target.value)} placeholder="Enter a product name" className={D.field} />
            </div>
            <div>
              <label className={D.label} htmlFor="product-slug">Slug <span className="text-red-400">*</span></label>
              <input id="product-slug" required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} placeholder="product-slug" className={D.field} />
            </div>
            <div>
              <label className={D.label} htmlFor="product-status">Status</label>
              <select id="product-status" value={status} onChange={(e) => setStatus(e.target.value)} className={D.field}>
                <option value="published">Active</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            {isEdit && (
              <div className="flex items-end pb-0.5">
                <label className="flex cursor-pointer items-center gap-2.5 select-none">
                  <div
                    onClick={() => setIsActive(!isActive)}
                    className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${isActive ? "bg-blue-600" : "bg-gray-200"}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isActive ? "translate-x-5" : "translate-x-0"}`} />
                  </div>
                  <span className="text-sm text-gray-700">{isActive ? "Active" : "Inactive"}</span>
                </label>
              </div>
            )}
            <div>
              <label className={D.label} htmlFor="product-brand">Brand</label>
              <select id="product-brand" value={brandId} onChange={(e) => setBrandId(e.target.value)} className={D.field}>
                <option value="">{loadingOptions ? "Loading…" : "Select brand"}</option>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </select>
            </div>
            <div>
              <label className={D.label} htmlFor="product-category">Category</label>
              <select id="product-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={D.field}>
                <option value="">{loadingOptions ? "Loading…" : "Select category"}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={D.label}>Tags</label>
              {tagOptions.length > 0 ? (
                <div className="flex min-h-11 flex-wrap gap-2">
                  {tagOptions.map((tag) => {
                    const selected = tags.includes(String(tag.id));
                    return (
                      <button key={tag.id} type="button" aria-pressed={selected}
                        onClick={() => setTags((cur) => selected ? cur.filter((id) => id !== String(tag.id)) : [...cur, String(tag.id)])}
                        className={`rounded-full border px-3 py-1.5 text-sm transition ${selected ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-500 hover:border-gray-400"}`}
                      >{tag.label}</button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-md border border-dashed border-gray-300 px-3 py-2.5 text-sm text-gray-500">
                  No tags yet. <Link href="/admin/catalog/tags" className="font-medium text-blue-400 hover:text-blue-700">Create a tag</Link>.
                </p>
              )}
            </div>
            <div>
              <label className={D.label} htmlFor="base-unit">Base unit</label>
              <select id="base-unit" value={unitId} onChange={(e) => setUnitId(e.target.value)} className={D.field}>
                <option value="1">Piece</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-6 md:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-500">
                <input type="checkbox" checked={purchaseOrderReturnable} onChange={(e) => setPurchaseOrderReturnable(e.target.checked)} className="h-4 w-4 accent-blue-500" />
                Purchase order returnable
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-500">
                <input type="checkbox" checked={includeStock} onChange={(e) => setIncludeStock(e.target.checked)} className="h-4 w-4 accent-blue-500" />
                Include stock
              </label>
            </div>
            <div className="md:col-span-2">
              <label className={D.label} htmlFor="product-description">Description</label>
              <textarea
                id="product-description"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter description"
                className="w-full resize-y rounded-md border border-gray-300 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
        </section>

        {/* ── Product Media ── */}
        <section className={D.section}>
          <h2 className={D.sectionTitle}>Product Media</h2>
          <p className={D.sectionSub}>Upload product photos for your catalog listing.</p>

          {/* Existing images in edit mode */}
          {isEdit && productImages.length > 0 && (
            <div className="mb-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Current images</p>
              <div className="flex flex-wrap gap-2.5">
                {productImages.map((img, i) => (
                  <div key={i} className="relative h-16 w-16 overflow-hidden rounded-md border border-gray-300 bg-white">
                    <Image src={img.original_url} alt={`image-${i}`} fill unoptimized className="object-cover" />
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500">To replace images, use the backend portal.</p>
            </div>
          )}

          <label
            htmlFor="product-media"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); setMediaFiles((f) => [...f, ...Array.from(e.dataTransfer.files).filter((file) => file.type.startsWith("image/"))]); }}
            className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-gray-300 bg-gray-50 px-5 py-8 text-center transition hover:border-blue-500 hover:bg-white"
          >
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-md bg-gray-200 text-gray-700"><FiUploadCloud size={22} /></span>
            <span className="text-sm font-medium text-gray-800">Drag & drop images here, or <span className="text-blue-400 underline">browse files</span></span>
            <span className="mt-2 text-xs text-gray-500">PNG, JPG, JPEG or WEBP</span>
            <input id="product-media" type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => setMediaFiles((f) => [...f, ...Array.from(e.target.files || [])])} className="sr-only" />
          </label>

          {mediaFiles.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {mediaFiles.map((file, i) => (
                <div key={`${file.name}-${i}`} className="relative overflow-hidden rounded-md border border-gray-300 bg-white">
                  <Image src={mediaPreviews[i] || ""} alt={file.name} width={180} height={130} unoptimized className="h-32 w-full object-cover" />
                  <div className="flex items-center justify-between gap-2 px-2 py-2">
                    <span className="truncate text-xs text-gray-500">{file.name}</span>
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setMediaFiles((f) => f.filter((_, fi) => fi !== i))} className="shrink-0 text-gray-500 hover:text-red-400"><FiTrash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Inventory & SKU (create only) / Variants (edit mode) ── */}
        {isEdit ? (
          /* ── Edit: variant rows ── */
          <section className={D.section}>
            <h2 className={D.sectionTitle}>Variants ({initialData?.variants?.length ?? 0})</h2>
            <p className={D.sectionSub}>Edit stock, pricing, and SKU for each variant.</p>
            <div className="divide-y divide-gray-200">
              {variantEdits.map((edit, idx) => {
                const original = initialData?.variants?.find((v) => v.id === edit.id);
                const optionLabel = original ? getOptionLabel(original) : `Variant ${idx + 1}`;
                return (
                  <div key={edit.id} className="py-6 first:pt-0 last:pb-0">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{optionLabel}</p>
                        <p className="mt-0.5 text-xs text-gray-500">SKU: {edit.sku || "—"} · ID: {edit.id}</p>
                      </div>
                      <label className="flex cursor-pointer select-none items-center gap-2">
                        <div onClick={() => updateVariantEdit(edit.id, "is_active", !edit.is_active)}
                          className={`relative h-5 w-10 cursor-pointer rounded-full transition-colors ${edit.is_active ? "bg-emerald-500" : "bg-gray-200"}`}>
                          <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${edit.is_active ? "translate-x-5" : "translate-x-0"}`} />
                        </div>
                        <span className="text-xs text-gray-500">{edit.is_active ? "Active" : "Inactive"}</span>
                      </label>
                    </div>

                    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: "Stock Qty", field: "total_stock_count" as const, type: "number" },
                        { label: "Unit Cost (BDT)", field: "unit_price" as const, type: "number" },
                        { label: "Retail Price (BDT)", field: "retail_price" as const, type: "number" },
                        { label: "SKU Code", field: "sku" as const, type: "text" },
                      ].map(({ label, field, type }) => (
                        <div key={field}>
                          <label className={D.label}>{label}</label>
                          <input
                            type={type}
                            min={type === "number" ? 0 : undefined}
                            value={edit[field] as string | number}
                            onChange={(e) => updateVariantEdit(edit.id, field, type === "number" ? Number(e.target.value) : e.target.value)}
                            className={D.field}
                          />
                        </div>
                      ))}
                    </div>

                    {original?.option_values && original.option_values.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {original.option_values.map((ov) => (
                          <span key={ov.id} className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                            {ov.option_name.en}: {ov.name.en}
                          </span>
                        ))}
                      </div>
                    )}

                    {edit.saved && <div className="mb-3"><Alert type="success" message="Variant updated successfully!" /></div>}
                    {edit.error && <div className="mb-3"><Alert type="error" message={edit.error} /></div>}

                    <button
                      type="button"
                      onClick={() => void handleSaveVariant(edit.id)}
                      disabled={edit.saving}
                      className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-800 hover:border-blue-500 hover:bg-gray-200 disabled:opacity-60"
                    >
                      {edit.saving ? <FiRefreshCw size={12} className="animate-spin" /> : <FiSave size={12} />}
                      {edit.saving ? "Saving…" : "Save Variant"}
                    </button>
                  </div>
                );
              })}
              {variantEdits.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-500">No variants found for this product.</p>
              )}
            </div>
            {productSave.saved && <div className="mt-4"><Alert type="success" message="Product info updated successfully!" /></div>}
            {productSave.error && <div className="mt-4"><Alert type="error" message={productSave.error} /></div>}
          </section>
        ) : (
          /* ── Create: inventory & SKU ── */
          <>
            <section className={D.section}>
              <h2 className={D.sectionTitle}>Inventory & SKU</h2>
              <p className={D.sectionSub}>Choose product type and inventory tracking.</p>
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { label: "Single / Non-variant product", sub: "One product with a single SKU and price.", value: false },
                  { label: "Variant product", sub: "Multiple options such as size or color.", value: true },
                ].map(({ label, sub, value }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setVariantProduct(value)}
                    className={`flex items-start justify-between rounded-md border p-4 text-left transition ${
                      variantProduct === value
                        ? "border-blue-500 bg-blue-600/10 ring-1 ring-blue-500"
                        : "border-gray-300 hover:bg-white"
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">{label}</span>
                      <span className="mt-1 block text-xs text-gray-500">{sub}</span>
                    </span>
                    <span className={`mt-1 h-5 w-5 rounded-full border-2 ${variantProduct === value ? "border-blue-500 bg-blue-500 shadow-[inset_0_0_0_3px_theme(colors.slate.900)]" : "border-gray-300"}`} />
                  </button>
                ))}
              </div>

              {variantProduct ? (
                <div className="mt-6 space-y-4">
                  <div className="grid gap-2 sm:grid-cols-[minmax(130px,0.35fr)_minmax(0,1fr)_auto]">
                    <input value={variantOptionName} onChange={(e) => setVariantOptionName(e.target.value)} placeholder="Option name, e.g. Size" className={D.field} />
                    <input value={variantOptions} onChange={(e) => setVariantOptions(e.target.value)} placeholder="Values, e.g. S, M, L, XL" className={D.field} />
                    <button type="button" onClick={addVariantRows} className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-blue-600/50 px-4 text-sm font-medium text-blue-400 hover:bg-blue-600/10"><FiPlus size={15} /> Add variants</button>
                  </div>
                  {variants.length > 0 && (
                    <div className="overflow-x-auto rounded-md border border-gray-300">
                      <table className="w-full min-w-[680px] text-left text-sm">
                        <thead className="bg-gray-100 text-xs uppercase text-gray-500">
                          <tr>
                            {["Variant", "SKU", "Stock", "Unit cost", "Retail price", ""].map((h) => (
                              <th key={h} className="px-3 py-3">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {variants.map((v, i) => (
                            <tr key={`${v.label}-${i}`}>
                              <td className="px-3 py-2.5 font-medium text-gray-700">{v.label}</td>
                              <td className="px-3 py-2.5"><input value={v.sku} onChange={(e) => updateVariant(i, "sku", e.target.value)} className="h-9 w-full rounded border border-gray-300 bg-white px-2 text-xs text-gray-800" /></td>
                              <td className="px-3 py-2.5"><input type="number" min="0" value={v.stock} onChange={(e) => updateVariant(i, "stock", Number(e.target.value))} className="h-9 w-20 rounded border border-gray-300 bg-white px-2 text-xs text-gray-800" /></td>
                              <td className="px-3 py-2.5"><input type="number" min="0" value={v.cost} onChange={(e) => updateVariant(i, "cost", e.target.value)} className="h-9 w-24 rounded border border-gray-300 bg-white px-2 text-xs text-gray-800" /></td>
                              <td className="px-3 py-2.5"><input type="number" min="0" value={v.retail} onChange={(e) => updateVariant(i, "retail", e.target.value)} className="h-9 w-24 rounded border border-gray-300 bg-white px-2 text-xs text-gray-800" /></td>
                              <td className="px-3 py-2.5"><button type="button" onClick={() => setVariants((cur) => cur.filter((_, ci) => ci !== i))} className="text-gray-500 hover:text-red-400"><FiTrash2 size={15} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={D.label} htmlFor="sku-mode">SKU</label>
                      <div className="flex">
                        <select id="sku-mode" value={skuMode} onChange={(e) => setSkuMode(e.target.value)} className="h-11 rounded-l-md border border-gray-300 bg-gray-200 px-3 text-sm text-gray-700">
                          <option value="manual">Manual</option>
                          <option value="automatic">Automatic</option>
                        </select>
                        <input
                          value={skuMode === "automatic" ? slugify(name).toUpperCase() : sku}
                          onChange={(e) => setSku(e.target.value)}
                          disabled={skuMode === "automatic"}
                          placeholder="PRODUCT-SKU"
                          className={`${D.field} rounded-l-none`}
                        />
                      </div>
                      {additionalSkus.map((code, i) => (
                        <div key={i} className="mt-2 flex gap-2">
                          <input value={code} onChange={(e) => setAdditionalSkus((c) => c.map((cur, ci) => ci === i ? e.target.value : cur))} placeholder={`Additional barcode ${i + 1}`} className={`${D.field} flex-1`} />
                          <button type="button" onClick={() => setAdditionalSkus((c) => c.filter((_, ci) => ci !== i))} className="flex h-11 w-11 items-center justify-center rounded-md border border-gray-300 text-gray-500 hover:border-red-700/50 hover:text-red-400"><FiTrash2 size={15} /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => setAdditionalSkus((c) => [...c, ""])} className="mt-2 text-sm font-medium text-blue-400 hover:text-blue-700">+ Add another code</button>
                    </div>
                    <div>
                      <label className={D.label} htmlFor="supplier">Supplier</label>
                      <select id="supplier" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={D.field}>
                        <option value="">Select supplier</option>
                        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={D.label} htmlFor="supplier-price">Supplier price</label>
                      <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span><input id="supplier-price" type="number" min="0" value={supplierPrice} onChange={(e) => setSupplierPrice(e.target.value)} placeholder="0.00" className={`${D.field} pl-8`} /></div>
                    </div>
                    <div>
                      <label className={D.label} htmlFor="current-inventory">Current inventory</label>
                      <input id="current-inventory" type="number" min="0" value={currentInventory} onChange={(e) => setCurrentInventory(e.target.value)} className={D.field} />
                    </div>
                    <div>
                      <label className={D.label} htmlFor="purchase-date">Purchase date</label>
                      <input id="purchase-date" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className={D.field} />
                    </div>
                  </div>
                  <aside className="rounded-md border border-gray-300 bg-white/60 p-4 text-sm text-gray-500">
                    <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-blue-400"><FiImage size={18} /></span>
                    <p className="font-medium text-gray-800">SKU & stock tracking</p>
                    <p className="mt-2 leading-6">The first SKU identifies this product for staff and customers.</p>
                    <p className="mt-3 text-xs text-gray-500">Estimated stock: <strong className="text-gray-700">{estimatedStock} pcs</strong></p>
                  </aside>
                </div>
              )}
            </section>

            <section className={D.section}>
              <h2 className={`${D.sectionTitle} uppercase tracking-wide text-base`}>Price</h2>
              <p className={D.sectionSub}>Set selling price details.</p>
              <div className="grid gap-4 rounded-md border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className={D.label} htmlFor="price-unit">Unit</label>
                  <select id="price-unit" value={unitId} onChange={(e) => setUnitId(e.target.value)} className={D.field}>
                    <option value="1">Piece</option>
                    {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className={D.label} htmlFor="unit-factor">Factor</label>
                  <input id="unit-factor" type="number" min="1" defaultValue="1" className={D.field} />
                </div>
                <div>
                  <label className={D.label} htmlFor="unit-cost">Unit cost</label>
                  <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span><input id="unit-cost" type="number" min="0" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="0.00" className={`${D.field} pl-8`} /></div>
                </div>
                <div>
                  <label className={D.label} htmlFor="retail-price">Retail price <span className="text-red-400">*</span></label>
                  <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span><input id="retail-price" required type="number" min="0" value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} placeholder="0.00" className={`${D.field} pl-8`} /></div>
                </div>
                <div>
                  <label className={D.label} htmlFor="markup">Markup (%)</label>
                  <div className="relative"><input id="markup" type="number" value={markup} onChange={(e) => setMarkup(e.target.value)} placeholder="0.00" className={`${D.field} pr-9`} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span></div>
                </div>
              </div>
            </section>
          </>
        )}
      </form>
    </div>
  );
}
