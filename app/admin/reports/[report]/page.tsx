"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  FiAlertCircle,
  FiBarChart2,
  FiCalendar,
  FiDownload,
  FiDollarSign,
  FiRefreshCw,
  FiUsers,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

type ReportKind = "sales" | "discounts" | "customers";
interface RawOrder {
  id: number | string;
  order_number?: string;
  status?: string;
  payment_status?: string;
  amount_due?: number | string;
  amount_paid?: number | string;
  total?: number | string;
  subtotal?: number | string;
  discount_total?: number | string;
  created_at?: string;
  customer?: { full_name?: string; email?: string; phone?: string };
  addresses?: Array<{ first_name?: string; last_name?: string; phone?: string; email?: string }>;
  shipping_address?: { first_name?: string; last_name?: string; phone?: string; email?: string };
  billing_address?: { first_name?: string; last_name?: string; phone?: string; email?: string };
}

const REPORTS: Record<ReportKind, { title: string; description: string }> = {
  sales: { title: "Sales Report", description: "Review order totals, payment status, and sales activity." },
  discounts: { title: "Discount Report", description: "Track discounts recorded on customer orders." },
  customers: { title: "Customer Report", description: "See customer order counts and spending from order history." },
};

const rowsFrom = (json: any): RawOrder[] => {
  const data = json?.data;
  return Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
};
const metaFrom = (json: any) => {
  const data = json?.data;
  return Array.isArray(data) ? json?.meta || {} : data || json?.meta || {};
};
const numeric = (value: unknown) => {
  if (value === undefined || value === null || value === "") return 0;
  const number = Number(String(value).replace(/[^\d.-]/g, ""));
  return Number.isFinite(number) ? number : 0;
};
const money = (value: number) => `৳${value.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const dateLabel = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
function customerFor(order: RawOrder) {
  const address = order.addresses?.[0] || order.shipping_address || order.billing_address;
  const name = [address?.first_name, address?.last_name].filter(Boolean).join(" ") || order.customer?.full_name || "Customer";
  const phone = address?.phone || order.customer?.phone || "";
  const email = address?.email || order.customer?.email || "";
  return { name, phone, email, key: (phone || email || (name !== "Customer" ? name : String(order.id))).toLowerCase() };
}
const orderTotal = (order: RawOrder) => numeric(order.total ?? order.subtotal ?? order.amount_due);
function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function ReportPage() {
  const params = useParams<{ report: string }>();
  const report = (params.report in REPORTS ? params.report : "sales") as ReportKind;
  const info = REPORTS[report];
  const [orders, setOrders] = useState<RawOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const firstResponse = await fetch(`${API_BASE_URL}/orders?per_page=100&page=1`);
      if (!firstResponse.ok) throw new Error(`Orders request failed (${firstResponse.status}).`);
      const firstJson = await firstResponse.json();
      const firstPage = rowsFrom(firstJson);
      const lastPage = Math.min(Math.max(1, Number(metaFrom(firstJson)?.last_page || 1)), 100);
      const pageResults: RawOrder[][] = [];
      for (let start = 2; start <= lastPage; start += 10) {
        const pageNumbers = Array.from(
          { length: Math.min(10, lastPage - start + 1) },
          (_, index) => start + index,
        );
        const chunk = await Promise.all(pageNumbers.map(async (page) => {
          const response = await fetch(`${API_BASE_URL}/orders?per_page=100&page=${page}`);
          if (!response.ok) throw new Error(`Could not load orders page ${page}.`);
          return rowsFrom(await response.json());
        }));
        pageResults.push(...chunk);
      }
      setOrders([...firstPage, ...pageResults.flat()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load report data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const timestamp = order.created_at ? new Date(order.created_at).getTime() : NaN;
    if (Number.isNaN(timestamp)) return !fromDate && !toDate;
    if (fromDate && timestamp < new Date(`${fromDate}T00:00:00`).getTime()) return false;
    if (toDate && timestamp > new Date(`${toDate}T23:59:59`).getTime()) return false;
    return true;
  }), [orders, fromDate, toDate]);

  const rows = useMemo(() => {
    if (report === "customers") {
      const customers = new Map<string, { name: string; phone: string; email: string; count: number; spend: number; lastOrder: string }>();
      filteredOrders.forEach((order) => {
        const customer = customerFor(order);
        const current = customers.get(customer.key) || { ...customer, count: 0, spend: 0, lastOrder: "" };
        current.count += 1;
        current.spend += orderTotal(order);
        if (!current.lastOrder || new Date(order.created_at || 0) > new Date(current.lastOrder)) current.lastOrder = order.created_at || "";
        customers.set(customer.key, current);
      });
      return [...customers.values()].sort((a, b) => b.spend - a.spend);
    }
    return (report === "discounts" ? filteredOrders.filter((order) => numeric(order.discount_total) > 0) : filteredOrders)
      .slice()
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }, [filteredOrders, report]);

  const summary = useMemo(() => ({
    orders: filteredOrders.length,
    discountedOrders: filteredOrders.filter((order) => numeric(order.discount_total) > 0).length,
    revenue: filteredOrders.reduce((sum, order) => sum + orderTotal(order), 0),
    paid: filteredOrders.reduce((sum, order) => sum + (numeric(order.amount_paid) || (order.payment_status === "paid" ? orderTotal(order) : 0)), 0),
    discounts: filteredOrders.reduce((sum, order) => sum + numeric(order.discount_total), 0),
  }), [filteredOrders]);

  const downloadCsv = () => {
    const header = report === "customers"
      ? ["Customer", "Phone", "Email", "Orders", "Spend", "Last order"]
      : ["Order", "Date", "Customer", "Phone", "Status", "Payment", "Total", "Discount"];
    const contentRows = report === "customers"
      ? (rows as Array<{ name: string; phone: string; email: string; count: number; spend: number; lastOrder: string }>).map((row) => [row.name, row.phone, row.email, row.count, row.spend, dateLabel(row.lastOrder)])
      : (rows as RawOrder[]).map((order) => {
          const customer = customerFor(order);
          return [order.order_number || order.id, dateLabel(order.created_at), customer.name, customer.phone, order.status, order.payment_status, orderTotal(order), numeric(order.discount_total)];
        });
    const csv = [header, ...contentRows].map((line) => line.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${report}-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ReportIcon = report === "customers" ? FiUsers : report === "discounts" ? FiDollarSign : FiBarChart2;
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex flex-col gap-4 border-b border-gray-200 bg-gray-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div><h1 className="text-[28px] font-semibold tracking-tight text-gray-900">{info.title}</h1><p className="mt-1 text-sm text-gray-500">{info.description}</p></div>
        <button type="button" onClick={downloadCsv} disabled={loading || rows.length === 0} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"><FiDownload size={15} />Export CSV</button>
      </header>

      <div className="space-y-5 p-4 sm:p-6 lg:p-7">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[{ label: report === "discounts" ? "Discounted orders" : "Orders", value: (report === "discounts" ? summary.discountedOrders : summary.orders).toLocaleString(), icon: ReportIcon }, { label: "Order total", value: money(summary.revenue), icon: FiBarChart2 }, { label: "Paid amount", value: money(summary.paid), icon: FiDollarSign }, { label: "Discounts", value: money(summary.discounts), icon: FiCalendar }].map((card) => {
            const Icon = card.icon;
            return <section key={card.label} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-600"><Icon size={17} /></span><p className="mt-3 text-xs font-medium uppercase tracking-wide text-gray-500">{card.label}</p><p className="mt-1 text-xl font-semibold text-gray-900">{loading ? "—" : card.value}</p></section>;
          })}
        </div>

        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 className="font-semibold text-gray-900">{info.title} data</h2><p className="mt-1 text-xs text-gray-500">{loading ? "Loading orders…" : `${rows.length.toLocaleString()} rows from ${filteredOrders.length.toLocaleString()} orders`}</p></div>
            <div className="flex flex-wrap items-end gap-2"><label className="text-xs text-gray-500">From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="mt-1 block h-9 rounded-md border border-gray-200 px-2.5 text-sm text-gray-700 outline-none focus:border-blue-400" /></label><label className="text-xs text-gray-500">To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="mt-1 block h-9 rounded-md border border-gray-200 px-2.5 text-sm text-gray-700 outline-none focus:border-blue-400" /></label><button aria-label="Refresh report" onClick={() => void loadOrders()} disabled={loading} className="flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50"><FiRefreshCw size={15} className={loading ? "animate-spin" : ""} /></button></div>
          </div>

          {error ? <div role="alert" className="m-4 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"><FiAlertCircle className="mt-0.5 shrink-0" /><div className="flex-1"><p className="font-medium">Report could not be loaded</p><p className="mt-1">{error}</p></div><button onClick={() => void loadOrders()} className="rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-medium">Retry</button></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                {report === "customers" ? <><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spend</th><th className="px-4 py-3">Last order</th></tr></thead><tbody className="divide-y divide-gray-200">{(rows as Array<{ name: string; phone: string; email: string; count: number; spend: number; lastOrder: string }>).map((row) => <tr key={`${row.name}-${row.phone}-${row.email}`} className="text-gray-700"><td className="px-4 py-3 font-medium text-gray-900">{row.name}</td><td className="px-4 py-3">{row.phone || "—"}</td><td className="px-4 py-3">{row.email || "—"}</td><td className="px-4 py-3">{row.count}</td><td className="px-4 py-3 font-medium">{money(row.spend)}</td><td className="px-4 py-3">{dateLabel(row.lastOrder)}</td></tr>)}</tbody></> : <><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Discount</th></tr></thead><tbody className="divide-y divide-gray-200">{(rows as RawOrder[]).map((order) => { const customer = customerFor(order); return <tr key={order.id} className="text-gray-700"><td className="px-4 py-3 font-medium text-gray-900">#{order.order_number || order.id}</td><td className="px-4 py-3">{dateLabel(order.created_at)}</td><td className="px-4 py-3"><span className="block font-medium">{customer.name}</span><span className="text-xs text-gray-500">{customer.phone}</span></td><td className="px-4 py-3 capitalize">{(order.status || "unknown").replaceAll("-", " ")}</td><td className="px-4 py-3 capitalize">{order.payment_status || "unpaid"}</td><td className="px-4 py-3 text-right font-medium">{money(numeric(order.amount_due ?? order.total))}</td><td className="px-4 py-3 text-right">{money(numeric(order.discount_total))}</td></tr>; })}</tbody></>}
                {!loading && rows.length === 0 && <tbody><tr><td colSpan={report === "customers" ? 6 : 7} className="px-4 py-12 text-center text-gray-500">No report data for this date range.</td></tr></tbody>}
              </table>
              {loading && <div className="space-y-2 p-4"><div className="h-10 animate-pulse rounded bg-gray-100" /><div className="h-10 animate-pulse rounded bg-gray-100" /><div className="h-10 animate-pulse rounded bg-gray-100" /></div>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
