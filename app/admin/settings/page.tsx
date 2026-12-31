"use client";

import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiRefreshCw, FiSave, FiSettings } from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";
import { DEFAULT_STOREFRONT_SETTINGS, normalizeStorefrontSettings, type StorefrontSettings } from "@/lib/storeSettings";

const fieldClass = "mt-1.5 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "block text-sm font-medium text-gray-700";

export default function SettingsPage() {
  const [settings, setSettings] = useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/settings`);
      if (!response.ok) throw new Error(`Settings request failed (${response.status}).`);
      setSettings(normalizeStorefrontSettings(await response.json()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load store settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadSettings(); }, []);

  const update = (field: keyof StorefrontSettings, value: string) => {
    setSettings((current) => {
      const next = { ...current, [field]: typeof current[field] === "number" ? (value === "" ? 0 : Number(value)) : value };
      if (field === "whatsappPhone" && current.whatsappLink === `https://wa.me/${current.whatsappPhone.replace(/[^\d]/g, "")}`) {
        next.whatsappLink = `https://wa.me/${value.replace(/[^\d]/g, "")}`;
      }
      return next;
    });
    setNotice("");
  };

  const saveSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      brand_name: settings.brandName,
      product_series: settings.productSeries,
      logo_src: settings.logoSrc,
      helpline_phone: settings.helplinePhone,
      whatsapp_phone: settings.whatsappPhone,
      whatsapp_text: settings.whatsappText,
      whatsapp_link: settings.whatsappLink,
      order_title: settings.orderTitle,
      order_subtitle: settings.orderSubtitle,
      order_button_text: settings.orderButtonText,
      shipping_dhaka_city_label: settings.dhakaCityLabel,
      shipping_dhaka_city_price: settings.dhakaCityPrice,
      shipping_dhaka_suburbs_label: settings.dhakaSuburbsLabel,
      shipping_dhaka_suburbs_price: settings.dhakaSuburbsPrice,
      shipping_outside_dhaka_label: settings.outsideDhakaLabel,
      shipping_outside_dhaka_price: settings.outsideDhakaPrice,
      customer_id: settings.customerId,
      channel_id: settings.channelId,
      branch_id: settings.branchId,
      organization_id: settings.organizationId,
      uom_id: settings.uomId,
      uom_code: settings.uomCode,
    };
    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Settings could not be saved (${response.status}).`);
      if (result?.data) setSettings(normalizeStorefrontSettings(result));
      setNotice("Settings saved. The landing page will use the updated store and checkout values.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const input = (field: keyof StorefrontSettings, label: string, type = "text") => <label className={labelClass}>{label}<input type={type} value={settings[field]} onChange={(event) => update(field, event.target.value)} className={fieldClass} /></label>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex flex-col gap-4 border-b border-gray-200 bg-gray-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8"><div><h1 className="text-[28px] font-semibold tracking-tight text-gray-900">Settings</h1><p className="mt-1 text-sm text-gray-500">Manage the store details and checkout values used by the landing page.</p></div><button onClick={() => void loadSettings()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"><FiRefreshCw size={15} className={loading ? "animate-spin" : ""} />Reload</button></header>
      <form onSubmit={saveSettings} className="space-y-5 p-4 sm:p-6 lg:p-7">
        {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><FiAlertCircle className="mt-0.5 shrink-0" />{error}</div>}
        {notice && <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><FiCheckCircle className="mt-0.5 shrink-0" />{notice}</div>}

        <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-600"><FiSettings size={18} /></span><div><h2 className="font-semibold text-gray-900">Store details</h2><p className="text-xs text-gray-500">These values appear in the landing page header, footer, and support links.</p></div></div><div className="grid gap-4 sm:grid-cols-2">{input("brandName", "Store name")}{input("productSeries", "Product series")}{input("logoSrc", "Logo URL or path")}{input("helplinePhone", "Helpline phone")}{input("whatsappPhone", "WhatsApp phone")}{input("whatsappText", "WhatsApp button text")}{input("whatsappLink", "WhatsApp link", "url")}</div></section>

        <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-gray-900">Checkout</h2><p className="mb-5 mt-1 text-xs text-gray-500">Order heading and delivery options used by the landing page order form.</p><div className="grid gap-4 sm:grid-cols-2">{input("orderTitle", "Order form title")}{input("orderSubtitle", "Order form subtitle")}{input("orderButtonText", "Submit button label")}{input("dhakaCityLabel", "Inside Dhaka label")}{input("dhakaCityPrice", "Inside Dhaka delivery (BDT)", "number")}{input("dhakaSuburbsLabel", "Dhaka suburbs label")}{input("dhakaSuburbsPrice", "Dhaka suburbs delivery (BDT)", "number")}{input("outsideDhakaLabel", "Outside Dhaka label")}{input("outsideDhakaPrice", "Outside Dhaka delivery (BDT)", "number")}</div></section>

        <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-gray-900">Order API mapping</h2><p className="mb-5 mt-1 text-xs text-gray-500">Identifiers included when the landing page sends an order to the API.</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{input("customerId", "Customer ID", "number")}{input("channelId", "Channel ID", "number")}{input("branchId", "Branch ID", "number")}{input("organizationId", "Organization ID", "number")}{input("uomId", "Unit of measure ID", "number")}{input("uomCode", "Unit code")}</div></section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={() => setSettings(DEFAULT_STOREFRONT_SETTINGS)} className="h-10 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-gray-600 hover:bg-gray-50">Reset form</button><button type="submit" disabled={saving || loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"><FiSave size={15} />{saving ? "Saving…" : "Save settings"}</button></div>
      </form>
    </div>
  );
}
