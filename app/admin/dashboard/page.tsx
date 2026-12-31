"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FiShoppingCart, FiTrendingUp, FiClock, FiPackage,
  FiRefreshCw, FiArrowRight, FiExternalLink, FiBox,
  FiDollarSign, FiSettings,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";
import { normalizeStorefrontSettings, DEFAULT_STOREFRONT_SETTINGS, type StorefrontSettings } from "@/lib/storeSettings";

// ── Types ────────────────────────────────────────────────────────────────────

interface RecentOrder {
  id: number;
  order_number: string;
  status: string;
  amount_due: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
}

interface DashboardData {
  totalOrders: number;
  todayOrders: number;
  newOrders: number;
  pendingRevenue: number;
  recentOrders: RecentOrder[];
  loading: boolean;
}

interface LandingSync {
  totalProducts: number;
  winterProducts: number;
  settings: StorefrontSettings;
  loading: boolean;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const WINTER = new Set(["jacket", "hoodie", "sweat shirt", "sweatshirt"]);

const STATUS_STYLE: Record<string, string> = {
  "order-placed": "bg-blue-100 text-blue-700 border-blue-200",
  processing:     "bg-amber-100 text-amber-700 border-amber-200",
  shipping:       "bg-violet-100 text-violet-700 border-violet-200",
  completed:      "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled:      "bg-red-100 text-red-700 border-red-200",
};
const STATUS_LABEL: Record<string, string> = {
  "order-placed": "New", processing: "Processing",
  shipping: "Shipping", completed: "Done", cancelled: "Cancelled",
};

function StatusPill({ status }: { status: string }) {
  const cls = STATUS_STYLE[status] ?? "border-gray-300 bg-gray-200/50 text-gray-500";
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-gray-200/60 ${className ?? ""}`} />;
}

// ── Main ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [dash, setDash] = useState<DashboardData>({
    totalOrders: 0, todayOrders: 0, newOrders: 0,
    pendingRevenue: 0, recentOrders: [], loading: true,
  });
  const [land, setLand] = useState<LandingSync>({
    totalProducts: 0, winterProducts: 0,
    settings: DEFAULT_STOREFRONT_SETTINGS, loading: true,
  });
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const loadDash = async () => {
    setDash((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/orders?per_page=50&page=1`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      const orders: any[] = json.data?.data || [];
      const total: number = json.data?.total || 0;
      const today = new Date().toDateString();
      setDash({
        loading: false,
        totalOrders: total,
        todayOrders: orders.filter((o) => new Date(o.created_at).toDateString() === today).length,
        newOrders: orders.filter((o) => o.status === "order-placed").length,
        pendingRevenue: orders
          .filter((o) => o.status !== "cancelled")
          .reduce((s, o) => s + (parseFloat(String(o.amount_due || "0").replace(/[^\d.]/g, "")) || 0), 0),
        recentOrders: orders.slice(0, 6).map((o) => {
          const addr = Array.isArray(o.addresses) ? o.addresses[0] : null;
          return {
            id: o.id,
            order_number: o.order_number,
            status: o.status,
            amount_due: o.amount_due,
            created_at: o.created_at,
            customer_name: addr ? `${addr.first_name || ""} ${addr.last_name || ""}`.trim() : o.customer?.full_name || "—",
            customer_phone: addr?.phone || o.customer?.phone || "—",
          };
        }),
      });
    } catch {
      setDash((s) => ({ ...s, loading: false }));
    }
  };

  const loadLanding = async () => {
    setLand((s) => ({ ...s, loading: true }));
    try {
      const [prodRes, settingsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/products?per_page=100&page=1`),
        fetch(`${API_BASE_URL}/settings`),
      ]);
      const prodJson = await prodRes.json();
      const products: any[] = Array.isArray(prodJson.data) ? prodJson.data : prodJson.data?.data || [];
      const active = products.filter((p) => p.is_active !== false && ["published", "active"].includes((p.status || "").toLowerCase()));
      const winter = active.filter((p) => WINTER.has((p.category?.name?.en || "").toLowerCase().trim()));
      const settings = settingsRes.ok ? normalizeStorefrontSettings(await settingsRes.json()) : DEFAULT_STOREFRONT_SETTINGS;
      setLand({ loading: false, totalProducts: active.length, winterProducts: winter.length, settings });
    } catch {
      setLand((s) => ({ ...s, loading: false }));
    }
  };

  const refresh = async () => {
    setLastRefresh(new Date());
    await Promise.all([loadDash(), loadLanding()]);
  };

  useEffect(() => { void refresh(); }, []);

  const statCards = [
    { label: "Total Orders", value: dash.totalOrders, icon: FiShoppingCart, color: "text-blue-400", bg: "bg-blue-50 border-blue-200" },
    { label: "Today", value: dash.todayOrders, icon: FiTrendingUp, color: "text-emerald-400", bg: "bg-emerald-50 border-emerald-200" },
    { label: "New Orders", value: dash.newOrders, icon: FiClock, color: "text-amber-400", bg: "bg-amber-50 border-amber-200" },
    { label: "Live on Page", value: land.winterProducts, icon: FiBox, color: "text-brand-400", bg: "bg-orange-50 border-orange-200" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-5 py-4 sm:px-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Updated {lastRefresh.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-gray-300 px-3 text-xs font-medium text-gray-500 hover:bg-white hover:text-gray-800">
            <FiExternalLink size={13} /> View Site
          </a>
          <button onClick={() => void refresh()} disabled={dash.loading || land.loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-gray-300 px-3 text-xs font-medium text-gray-500 hover:bg-white disabled:opacity-50">
            <FiRefreshCw size={13} className={(dash.loading || land.loading) ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-5 lg:p-6">

        {/* ── Stat row ── */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className={`rounded-lg border ${bg} p-4`}>
              <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${bg} ${color}`}>
                <Icon size={16} />
              </div>
              {dash.loading || land.loading
                ? <Skeleton className="h-7 w-14 mb-1" />
                : <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
              }
              <p className="text-xs font-medium text-gray-500">{label}</p>
            </div>
          ))}
        </div>

        {/* ── Revenue + Landing sync ── */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Revenue */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
              <FiDollarSign size={13} /> Revenue (non-cancelled)
            </div>
            {dash.loading
              ? <Skeleton className="h-9 w-40 mt-2" />
              : <p className="mt-2 font-latin text-3xl font-bold text-gray-900">
                  ৳{dash.pendingRevenue.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </p>
            }
            <p className="mt-1 text-xs text-gray-500">From first 50 orders</p>
          </div>

          {/* Landing page sync */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
                <FiExternalLink size={13} /> Landing Page Sync
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
              </span>
            </div>
            {land.loading ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-5 w-2/3" />
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Brand</span>
                  <span className="font-semibold text-gray-800">{land.settings.brandName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Winter products shown</span>
                  <span className="font-semibold text-gray-800">{land.winterProducts} / {land.totalProducts}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Helpline</span>
                  <span className="font-latin font-semibold text-gray-800">{land.settings.helplinePhone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Dhaka delivery</span>
                  <span className="font-latin font-semibold text-gray-800">৳{land.settings.dhakaCityPrice}</span>
                </div>
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Link href="/admin/settings" className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300">
                <FiSettings size={11} /> Settings
              </Link>
              <span className="text-gray-700">·</span>
              <Link href="/admin/products" className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300">
                <FiPackage size={11} /> Products
              </Link>
            </div>
          </div>
        </div>

        {/* ── Recent Orders ── */}
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-gray-800">Recent Orders</h2>
            <Link href="/admin/orders" className="flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300">
              All Orders <FiArrowRight size={12} />
            </Link>
          </div>

          {dash.loading ? (
            <div className="space-y-2.5 p-5">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : dash.recentOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-500">No orders yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-white">
                  <tr>
                    {["Order #", "Customer", "Status", "Total", "Date"].map((h, i) => (
                      <th key={h} className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 ${i >= 3 ? "text-right" : "text-left"} ${i === 1 ? "hidden sm:table-cell" : ""} ${i === 4 ? "hidden md:table-cell" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {dash.recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-gray-100 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-semibold text-blue-400 hover:text-blue-300">
                          {o.order_number}
                        </Link>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <p className="font-medium text-gray-700">{o.customer_name}</p>
                        <p className="font-mono text-[11px] text-gray-500">{o.customer_phone}</p>
                      </td>
                      <td className="px-4 py-3"><StatusPill status={o.status} /></td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800">{o.amount_due}</td>
                      <td className="hidden px-4 py-3 text-right text-xs text-gray-500 md:table-cell">{fmt(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
