"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiEdit2,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTag,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

type ResourceKey = "brands" | "categories" | "suppliers" | "tags" | "units";
type CatalogRecord = Record<string, any> & { id: number | string };

interface Draft {
  name: string;
  slug: string;
  description: string;
  active: boolean;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  code: string;
  symbol: string;
  factor: string;
  color: string;
  parentId: string;
}

const RESOURCE_CONFIG: Record<ResourceKey, { title: string; singular: string; description: string; endpoint: string; helper: string }> = {
  brands: { title: "Brands", singular: "Brand", description: "Manage the brands available in your product catalog.", endpoint: "brands", helper: "Brands are available when creating and editing products." },
  categories: { title: "Categories", singular: "Category", description: "Organize products into clear catalog categories.", endpoint: "categories", helper: "Categories are available when creating and editing products." },
  suppliers: { title: "Suppliers", singular: "Supplier", description: "Keep supplier contact and purchasing details in one place.", endpoint: "suppliers", helper: "Supplier details can be selected on product inventory forms." },
  tags: { title: "Tags", singular: "Tag", description: "Create reusable tags for product discovery and organization.", endpoint: "tags", helper: "Tags can be assigned to products in the catalog." },
  units: { title: "Units of Measurement", singular: "Unit", description: "Set up base units and unit codes used for inventory and pricing.", endpoint: "units", helper: "Units are used by product quantities and unit pricing." },
};

const emptyDraft = (): Draft => ({
  name: "",
  slug: "",
  description: "",
  active: true,
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  code: "",
  symbol: "",
  factor: "1",
  color: "#2563eb",
  parentId: "",
});

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function rowsFromResponse(json: any): CatalogRecord[] {
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.data?.data)) return json.data.data;
  if (Array.isArray(json)) return json;
  return [];
}

function getName(item: CatalogRecord) {
  const value = item.name?.en || item.name?.default || item.name || item.title || item.company_name;
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") return String(value.en || value.default || value.name || `Record ${item.id}`);
  return `Record ${item.id}`;
}

function getSlug(item: CatalogRecord) {
  return item.slug || item.code || item.symbol || "—";
}

function draftFromRecord(item?: CatalogRecord): Draft {
  if (!item) return emptyDraft();
  return {
    ...emptyDraft(),
    name: getName(item),
    slug: item.slug || "",
    description: item.description?.en || item.description || "",
    active: item.is_active !== false,
    contactPerson: item.contact_person || item.contact_name || "",
    phone: item.phone || item.mobile || "",
    email: item.email || "",
    address: item.address || "",
    code: item.code || item.uom_code || "",
    symbol: item.symbol || item.abbreviation || "",
    factor: String(item.factor || item.conversion_factor || 1),
    color: item.color || "#2563eb",
    parentId: item.parent_id ? String(item.parent_id) : "",
  };
}

function getPayload(resource: ResourceKey, draft: Draft) {
  const active = { is_active: draft.active };
  if (resource === "suppliers") {
    return {
      name: { en: draft.name.trim() },
      contact_person: draft.contactPerson.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      address: draft.address.trim(),
      ...active,
    };
  }
  if (resource === "units") {
    return {
      name: { en: draft.name.trim() },
      code: draft.code.trim(),
      uom_code: draft.code.trim(),
      symbol: draft.symbol.trim(),
      factor: Number(draft.factor || 1),
      conversion_factor: Number(draft.factor || 1),
      is_base: Number(draft.factor || 1) === 1,
      ...active,
    };
  }
  if (resource === "categories") {
    return {
      name: { en: draft.name.trim() },
      slug: draft.slug.trim() || slugify(draft.name),
      description: { en: draft.description.trim() },
      parent_id: draft.parentId ? Number(draft.parentId) : null,
      ...active,
    };
  }
  if (resource === "tags") {
    return { name: { en: draft.name.trim() }, slug: draft.slug.trim() || slugify(draft.name), color: draft.color, ...active };
  }
  return {
    name: { en: draft.name.trim() },
    slug: draft.slug.trim() || slugify(draft.name),
    description: { en: draft.description.trim() },
    ...active,
  };
}

export default function CatalogManager({ resource }: { resource: ResourceKey }) {
  const config = RESOURCE_CONFIG[resource];
  const [records, setRecords] = useState<CatalogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogRecord | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/${config.endpoint}?per_page=100`);
      if (!response.ok) throw new Error(`Could not load ${config.title.toLowerCase()}.`);
      const json = await response.json();
      setRecords(rowsFromResponse(json));
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not load ${config.title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, config.title]);

  useEffect(() => { void fetchRecords(); }, [fetchRecords]);

  const visibleRecords = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return records;
    return records.filter((record) => [getName(record), getSlug(record), record.email, record.phone, record.contact_person, record.symbol].some((field) => String(field || "").toLowerCase().includes(value)));
  }, [query, records]);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft());
    setSlugTouched(false);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (record: CatalogRecord) => {
    setEditing(record);
    setDraft(draftFromRecord(record));
    setSlugTouched(true);
    setError("");
    setModalOpen(true);
  };

  const saveRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const endpoint = editing ? `${API_BASE_URL}/${config.endpoint}/${editing.id}` : `${API_BASE_URL}/${config.endpoint}`;
      const response = await fetch(endpoint, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(getPayload(resource, draft)),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        const firstValidationError = Object.values(json.errors || {}).flat().find((value) => typeof value === "string");
        throw new Error(String(firstValidationError || json.message || `${config.singular} could not be saved.`));
      }
      setModalOpen(false);
      setNotice(`${config.singular} ${editing ? "updated" : "created"}.`);
      window.setTimeout(() => setNotice(""), 3000);
      await fetchRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : `${config.singular} could not be saved.`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (record: CatalogRecord) => {
    if (!window.confirm(`Delete ${getName(record)}? This action cannot be undone.`)) return;
    setDeletingId(record.id);
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/${config.endpoint}/${record.id}`, { method: "DELETE" });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || `${config.singular} could not be deleted.`);
      setRecords((current) => current.filter((item) => item.id !== record.id));
      setNotice(`${config.singular} deleted.`);
      window.setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : `${config.singular} could not be deleted.`);
    } finally {
      setDeletingId(null);
    }
  };

  const fieldClass = "h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
  const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

  return (
    <div className="min-h-screen">
      <header className="flex flex-col gap-4 border-b border-gray-200 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div><h1 className="text-[28px] font-semibold tracking-tight text-gray-900">{config.title}</h1><p className="mt-1 text-sm text-gray-500">{config.description}</p></div>
        <button onClick={openCreate} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-md bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 sm:self-auto"><FiPlus size={18} /> Add {config.singular}</button>
      </header>

      <div className="p-4 sm:p-6 lg:p-7">
        {notice && <div role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</div>}
        {error && !modalOpen && <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-medium text-gray-700">{visibleRecords.length} {visibleRecords.length === 1 ? config.singular.toLowerCase() : config.title.toLowerCase()}</p><p className="mt-0.5 text-xs text-gray-500">{config.helper}</p></div>
            <div className="flex items-center gap-2"><div className="relative"><FiSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" /><input aria-label={`Search ${config.title.toLowerCase()}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}`} className="h-10 w-full rounded-md border border-gray-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:w-64" /></div><button onClick={() => void fetchRecords()} disabled={loading} aria-label={`Refresh ${config.title.toLowerCase()}`} className="flex h-10 w-10 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50"><FiRefreshCw size={15} className={loading ? "animate-spin" : ""} /></button></div>
          </div>

          {loading ? <div className="space-y-3 p-5">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-14 animate-pulse rounded-md bg-gray-100" />)}</div> : error && records.length === 0 ? <div className="px-6 py-16 text-center"><FiAlertCircle size={24} className="mx-auto mb-3 text-red-500" /><p className="font-medium text-gray-800">{error}</p><button onClick={() => void fetchRecords()} className="mt-4 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700">Try again</button></div> : visibleRecords.length === 0 ? <div className="px-6 py-16 text-center"><FiTag size={28} className="mx-auto mb-3 text-gray-700" /><p className="font-medium text-gray-700">No {config.title.toLowerCase()} found</p><p className="mt-1 text-sm text-gray-500">Add one to make it available in your catalog.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500"><tr><th className="px-5 py-4">Name</th><th className="px-4 py-4">Code / slug</th><th className="px-4 py-4">Details</th><th className="px-4 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{visibleRecords.map((record) => <tr key={record.id} className="hover:bg-white/80"><td className="px-5 py-4"><p className="font-semibold text-gray-800">{getName(record)}</p>{resource === "suppliers" && <p className="mt-1 text-xs text-gray-500">{record.email || "No email"}</p>}</td><td className="px-4 py-4 font-mono text-xs text-gray-500">{getSlug(record)}</td><td className="px-4 py-4 text-sm text-gray-500">{resource === "suppliers" ? [record.contact_person || record.contact_name, record.phone].filter(Boolean).join(" · ") || "—" : resource === "units" ? [record.symbol || record.abbreviation, record.factor || record.conversion_factor ? `Factor ${record.factor || record.conversion_factor}` : ""].filter(Boolean).join(" · ") || "—" : resource === "categories" && record.parent ? getName(record.parent) : record.description?.en || record.description || record.color || "—"}</td><td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${record.is_active === false ? "border-gray-200 bg-gray-50 text-gray-500" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{record.is_active === false ? "Inactive" : "Active"}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={() => openEdit(record)} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-gray-200 px-3 text-xs font-medium text-gray-700 hover:bg-gray-50"><FiEdit2 size={13} /> Edit</button><button onClick={() => void deleteRecord(record)} disabled={deletingId === record.id} aria-label={`Delete ${getName(record)}`} className="flex h-9 w-9 items-center justify-center rounded-md border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50"><FiTrash2 size={14} /></button></div></td></tr>)}</tbody></table></div>}
        </section>
      </div>

      {modalOpen && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/10 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><form role="dialog" aria-modal="true" aria-labelledby="catalog-modal-title" onSubmit={(event) => void saveRecord(event)} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-gray-200 bg-white p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-start justify-between"><div><h2 id="catalog-modal-title" className="text-xl font-semibold text-gray-900">{editing ? "Edit" : "Add"} {config.singular}</h2><p className="mt-1 text-sm text-gray-500">Save the details used across your product catalog.</p></div><button type="button" aria-label="Close" onClick={() => setModalOpen(false)} className="rounded p-1.5 text-gray-500 hover:bg-gray-100"><FiX size={18} /></button></div>
        {error && <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="catalog-name" className={labelClass}>Name <span className="text-red-500">*</span></label><input id="catalog-name" required autoFocus value={draft.name} onChange={(event) => { const value = event.target.value; setDraft((current) => ({ ...current, name: value, slug: slugTouched ? current.slug : slugify(value) })); }} className={fieldClass} placeholder={`${config.singular} name`} /></div>
          {(resource === "brands" || resource === "categories" || resource === "tags") && <div><label htmlFor="catalog-slug" className={labelClass}>Slug</label><input id="catalog-slug" value={draft.slug} onChange={(event) => { setSlugTouched(true); setDraft((current) => ({ ...current, slug: slugify(event.target.value) })); }} className={fieldClass} placeholder="auto-generated-from-name" /></div>}
          {resource === "categories" && <div><label htmlFor="catalog-parent" className={labelClass}>Parent category</label><select id="catalog-parent" value={draft.parentId} onChange={(event) => setDraft((current) => ({ ...current, parentId: event.target.value }))} className={fieldClass}><option value="">No parent</option>{records.filter((record) => record.id !== editing?.id).map((record) => <option key={record.id} value={record.id}>{getName(record)}</option>)}</select></div>}
          {resource === "suppliers" && <><div><label htmlFor="supplier-contact" className={labelClass}>Contact person</label><input id="supplier-contact" value={draft.contactPerson} onChange={(event) => setDraft((current) => ({ ...current, contactPerson: event.target.value }))} className={fieldClass} /></div><div><label htmlFor="supplier-phone" className={labelClass}>Phone</label><input id="supplier-phone" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} className={fieldClass} /></div><div><label htmlFor="supplier-email" className={labelClass}>Email</label><input id="supplier-email" type="email" value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} className={fieldClass} /></div><div className="sm:col-span-2"><label htmlFor="supplier-address" className={labelClass}>Address</label><textarea id="supplier-address" rows={3} value={draft.address} onChange={(event) => setDraft((current) => ({ ...current, address: event.target.value }))} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" /></div></>}
          {resource === "units" && <><div><label htmlFor="unit-code" className={labelClass}>Unit code</label><input id="unit-code" value={draft.code} onChange={(event) => setDraft((current) => ({ ...current, code: event.target.value }))} className={fieldClass} placeholder="pcs" /></div><div><label htmlFor="unit-symbol" className={labelClass}>Symbol</label><input id="unit-symbol" value={draft.symbol} onChange={(event) => setDraft((current) => ({ ...current, symbol: event.target.value }))} className={fieldClass} placeholder="pc" /></div><div><label htmlFor="unit-factor" className={labelClass}>Conversion factor</label><input id="unit-factor" type="number" min="0.0001" step="any" value={draft.factor} onChange={(event) => setDraft((current) => ({ ...current, factor: event.target.value }))} className={fieldClass} /></div></>}
          {resource === "tags" && <div><label htmlFor="tag-color" className={labelClass}>Tag color</label><div className="flex h-10 items-center gap-3 rounded-md border border-gray-300 px-2"><input id="tag-color" type="color" value={draft.color} onChange={(event) => setDraft((current) => ({ ...current, color: event.target.value }))} className="h-7 w-9 cursor-pointer border-0 bg-transparent" /><span className="text-sm text-gray-500">{draft.color}</span></div></div>}
          {(resource === "brands" || resource === "categories") && <div className="sm:col-span-2"><label htmlFor="catalog-description" className={labelClass}>Description</label><textarea id="catalog-description" rows={3} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" /></div>}
          <label className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2"><input type="checkbox" checked={draft.active} onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))} className="h-4 w-4 accent-blue-600" /> Active</label>
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t border-gray-200 pt-4"><button type="button" onClick={() => setModalOpen(false)} className="h-10 rounded-md border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><FiPlus size={15} />{saving ? "Saving…" : editing ? `Save ${config.singular}` : `Add ${config.singular}`}</button></div>
      </form></div>}
    </div>
  );
}
