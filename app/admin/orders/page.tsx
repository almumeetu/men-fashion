"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiAlertCircle,
  FiCalendar,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiShoppingBag,
  FiUser,
  FiX,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface OrderSummary {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  amount_due?: string;
  total?: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  items_count: number;
  items_summary: string;
}

interface PaginationMeta {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
}

const ORDER_TABS = [
  { value: "", label: "All" },
  { value: "order-placed", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipping", label: "Shipped" },
  { value: "completed", label: "Delivered" },
  { value: "returned", label: "Returned" },
];

const STATUS_LOOKUP: Record<string, { label: string; classes: string }> = {
  "order-placed": { label: "Pending", classes: "border-amber-200 bg-amber-50 text-amber-700" },
  processing: { label: "Processing", classes: "border-blue-200 bg-blue-50 text-blue-700" },
  shipping: { label: "Shipped", classes: "border-violet-200 bg-violet-50 text-violet-700" },
  completed: { label: "Delivered", classes: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  returned: { label: "Returned", classes: "border-orange-200 bg-orange-50 text-orange-700" },
  cancelled: { label: "Cancelled", classes: "border-red-200 bg-red-50 text-red-700" },
};

const getOrderRows = (json: any) => {
  const data = json?.data;
  return Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
};

const formatDate = (value?: string, includeTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", includeTime
    ? { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { month: "short", day: "numeric", year: "numeric" });
};

const amount = (value: unknown) => {
  if (value === undefined || value === null || value === "") return "—";
  const parsed = Number(String(value).replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? `৳${parsed.toLocaleString("en-BD")}` : String(value);
};

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_LOOKUP[status] || { label: status || "Unknown", classes: "border-gray-200 bg-gray-50 text-gray-600" };
  return <span className={`inline-flex rounded border px-2 py-1 text-xs font-medium ${config.classes}`}>{config.label}</span>;
}

function PaymentBadge({ status }: { status: string }) {
  const paid = status === "paid";
  return <span className={`inline-flex rounded border px-2 py-1 text-xs font-medium ${paid ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{paid ? "Paid" : "Unpaid"}</span>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [order, setOrder] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(currentPage), per_page: "15" });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      if (paymentFilter) params.set("payment_status", paymentFilter);
      const response = await fetch(`${API_BASE_URL}/orders?${params}`);
      if (!response.ok) throw new Error("Could not load orders. Please try again.");
      const json = await response.json();
      const data = json?.data;
      const rawOrders = getOrderRows(json);
      const mapped: OrderSummary[] = rawOrders.map((item: any) => {
        const address = Array.isArray(item.addresses) ? item.addresses[0] : item.shipping_address || item.billing_address;
        const items = item.items || [];
        return {
          id: item.id,
          order_number: item.order_number || `#${item.id}`,
          status: item.status || "order-placed",
          payment_status: item.payment_status || "unpaid",
          amount_due: item.amount_due,
          total: item.total,
          created_at: item.created_at,
          customer_name: address ? `${address.first_name || ""} ${address.last_name || ""}`.trim() || "Customer" : item.customer?.full_name || "Customer",
          customer_phone: address?.phone || item.customer?.phone || "—",
          items_count: items.length,
          items_summary: items.map((entry: any) => entry.description || "").filter(Boolean).join(", "),
        };
      });
      setOrders(mapped);
      const meta = Array.isArray(data) ? json.meta || {} : data || {};
      setPagination({ currentPage: Number(meta.current_page || 1), lastPage: Number(meta.last_page || 1), perPage: Number(meta.per_page || 15), total: Number(meta.total ?? mapped.length) });
      setSelectedId((active) => active && mapped.some((item) => item.id === active) ? active : mapped[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, paymentFilter, search, statusFilter]);

  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  const fetchOrderDetails = useCallback(async (id: number) => {
    setDetailLoading(true);
    setDetailError("");
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${id}`);
      if (!response.ok) throw new Error("Order details could not be loaded.");
      const json = await response.json();
      setOrder(json.data || json);
    } catch (err) {
      setOrder(null);
      setDetailError(err instanceof Error ? err.message : "Order details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => { if (selectedId) void fetchOrderDetails(selectedId); else setOrder(null); }, [fetchOrderDetails, selectedId]);

  const selectedSummary = orders.find((item) => item.id === selectedId);
  const currentTab = ORDER_TABS.find((tab) => tab.value === statusFilter)?.label || "All";
  const orderAddress = useMemo(() => {
    if (!order) return null;
    return Array.isArray(order.addresses) ? order.addresses[0] : order.shipping_address || order.billing_address || null;
  }, [order]);

  const updateOrderStatus = async (nextStatus: string) => {
    if (!selectedId) return;
    setStatusUpdating(true);
    setStatusMessage("");
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${selectedId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Order status could not be updated.");
      setStatusMessage(nextStatus === "cancelled" ? "Order cancelled." : "Order accepted and moved to processing.");
      await fetchOrderDetails(selectedId);
      await fetchOrders();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Order status could not be updated.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const currentItems: any[] = order?.items || [];
  const shippingCharge = order?.meta_data?.shipping_charge?.amount ?? order?.shipping_charge ?? 0;
  const paidAmount = order?.amount_paid ?? order?.paid_amount ?? "0";
  const dueAmount = order?.amount_due ?? order?.total ?? selectedSummary?.amount_due ?? selectedSummary?.total;
  const orderNumber = order?.order_number || selectedSummary?.order_number || "Order details";
  const customerName = orderAddress ? `${orderAddress.first_name || ""} ${orderAddress.last_name || ""}`.trim() : order?.customer?.full_name || selectedSummary?.customer_name || "Customer";
  const email = order?.customer?.email || order?.email || "—";
  const fullAddress = orderAddress ? [orderAddress.address, orderAddress.area, orderAddress.city, orderAddress.state, orderAddress.postcode, orderAddress.country].filter(Boolean) : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-5 py-5 sm:px-8">
        <div><h1 className="text-[28px] font-semibold tracking-tight text-gray-900">Orders</h1><p className="mt-1 text-sm text-gray-500">Search, filter, and manage customer orders.</p></div>
        <div className="inline-flex h-11 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-600 shadow-sm"><FiPackage size={17} className="text-gray-500" />{pagination.total.toLocaleString()} total</div>
      </header>

      <div className="px-4 pt-4 sm:px-6 lg:px-7">
        <div className="flex gap-5 overflow-x-auto border-b border-gray-200" role="tablist" aria-label="Filter orders by status">
          {ORDER_TABS.map((tab) => <button key={tab.value || "all"} role="tab" aria-selected={statusFilter === tab.value} onClick={() => { setStatusFilter(tab.value); setCurrentPage(1); }} className={`relative shrink-0 px-1 py-3 text-sm font-medium transition ${statusFilter === tab.value ? "text-gray-900" : "text-gray-500 hover:text-gray-800"}`}>{tab.label}{statusFilter === tab.value && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-blue-600" />}</button>)}
        </div>

        <div className="grid gap-4 py-5 xl:grid-cols-[minmax(340px,0.78fr)_minmax(0,1.7fr)]">
          <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="space-y-3 border-b border-gray-100 bg-white p-4">
              <form onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); setCurrentPage(1); }} className="relative"><FiSearch size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" /><input aria-label="Search order number, customer name or phone" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Order no. / Name / Phone" className="h-11 w-full rounded-md border border-gray-200 pl-10 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></form>
              <div className="flex items-center justify-between gap-3"><label htmlFor="payment-filter" className="text-xs font-semibold uppercase tracking-wide text-gray-500">Payment:</label><select id="payment-filter" value={paymentFilter} onChange={(event) => { setPaymentFilter(event.target.value); setCurrentPage(1); }} className="h-10 min-w-40 rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-400"><option value="">All payments</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select><button aria-label="Refresh orders" onClick={() => void fetchOrders()} disabled={loading} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50"><FiRefreshCw size={15} className={loading ? "animate-spin" : ""} /></button></div>
            </div>

            <div className="max-h-[calc(100vh-275px)] min-h-[330px] overflow-y-auto p-2.5">
              {loading ? <div className="space-y-2 p-1">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-32 animate-pulse rounded-md bg-gray-100" />)}</div> : error ? <div className="px-5 py-12 text-center"><FiAlertCircle size={23} className="mx-auto mb-2 text-red-500" /><p className="text-sm font-medium text-gray-800">Orders could not be loaded</p><p className="mt-1 text-xs text-gray-500">{error}</p><button onClick={() => void fetchOrders()} className="mt-4 rounded border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700">Try again</button></div> : orders.length === 0 ? <div className="px-5 py-14 text-center text-sm text-gray-500">No {currentTab.toLowerCase()} orders found.</div> : orders.map((item) => {
                const selected = item.id === selectedId;
                return <button key={item.id} onClick={() => { setStatusMessage(""); setSelectedId(item.id); }} className={`mb-2.5 block w-full rounded-md border p-3.5 text-left transition ${selected ? "border-gray-300 bg-gray-50 ring-1 ring-gray-200" : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-100/60"}`}>
                  <div className="flex items-start justify-between gap-3"><span className="truncate font-semibold text-gray-800">#{item.order_number.replace(/^#/, "")}</span><span className="font-semibold text-gray-900">{amount(item.amount_due || item.total)}</span></div>
                  <div className="mt-2 flex items-center justify-between gap-3 text-sm"><span className="truncate text-gray-600">{item.customer_name}</span><span className="shrink-0 text-xs text-gray-500">{item.items_count} {item.items_count === 1 ? "item" : "items"}</span></div>
                  <p className="mt-2 text-xs text-gray-500">{formatDate(item.created_at, true)}</p>
                  <div className="mt-2.5 flex gap-2"><StatusBadge status={item.status} /><PaymentBadge status={item.payment_status} /></div>
                </button>;
              })}
            </div>

            {!loading && !error && pagination.lastPage > 1 && <div className="flex items-center justify-between border-t border-gray-100 px-3 py-3"><span className="text-xs text-gray-500">Page {pagination.currentPage} of {pagination.lastPage}</span><div className="flex gap-1"><button aria-label="Previous page" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage <= 1} className="flex h-8 w-8 items-center justify-center rounded border border-gray-200 text-gray-600 disabled:opacity-40"><FiChevronLeft size={15} /></button><button aria-label="Next page" onClick={() => setCurrentPage((page) => Math.min(pagination.lastPage, page + 1))} disabled={currentPage >= pagination.lastPage} className="flex h-8 w-8 items-center justify-center rounded border border-gray-200 text-gray-600 disabled:opacity-40"><FiChevronRight size={15} /></button></div></div>}
          </section>

          <section className="min-w-0 space-y-4">
            {detailLoading ? <div className="space-y-4"><div className="h-28 animate-pulse rounded-lg bg-white" /><div className="grid gap-4 md:grid-cols-2"><div className="h-48 animate-pulse rounded-lg bg-white" /><div className="h-48 animate-pulse rounded-lg bg-white" /></div><div className="h-64 animate-pulse rounded-lg bg-white" /></div> : detailError ? <div className="rounded-lg border border-gray-200 bg-white px-6 py-16 text-center"><FiAlertCircle size={25} className="mx-auto mb-3 text-red-500" /><p className="font-medium text-gray-800">{detailError}</p><button onClick={() => selectedId && void fetchOrderDetails(selectedId)} className="mt-4 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700">Try again</button></div> : !selectedSummary ? <div className="flex min-h-[460px] flex-col items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500"><FiShoppingBag size={30} className="mb-3" /><p className="text-sm">Select an order to view its details.</p></div> : <>
              <div className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600"><FiCalendar size={20} /></span><div className="min-w-0"><h2 className="truncate text-lg font-semibold text-gray-900">Order #{orderNumber.replace(/^#/, "")}</h2><p className="mt-0.5 text-sm text-gray-500">Placed on {formatDate(order?.created_at || selectedSummary.created_at, true)}</p></div></div>
                <div className="flex flex-wrap items-center gap-2"><div className="mr-1"><p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">Payment status</p><PaymentBadge status={order?.payment_status || selectedSummary.payment_status} /></div>{selectedSummary.status === "order-placed" && <><button onClick={() => void updateOrderStatus("processing")} disabled={statusUpdating} className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><FiCheck size={16} />{statusUpdating ? "Updating…" : "Accept"}</button><button onClick={() => void updateOrderStatus("cancelled")} disabled={statusUpdating} className="inline-flex h-10 items-center gap-2 rounded-md bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"><FiX size={16} />Cancel</button></>}</div>
              </div>

              {statusMessage && <p role="status" className={`rounded-md border px-4 py-2.5 text-sm ${statusMessage.toLowerCase().includes("could not") ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{statusMessage}</p>}

              <div className="grid gap-4 md:grid-cols-2">
                <section className="min-h-40 rounded-lg border border-gray-200 bg-white p-5 shadow-sm"><h3 className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500"><FiUser size={15} /> Customer details</h3><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">{customerName.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="font-semibold text-gray-800">{customerName}</p><p className="mt-0.5 truncate text-sm text-gray-500">{email}</p><p className="mt-1 text-sm text-gray-500">{orderAddress?.phone || selectedSummary.customer_phone}</p></div></div></section>
                <section className="min-h-40 rounded-lg border border-gray-200 bg-white p-5 shadow-sm"><h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500"><span className="h-2 w-2 rounded-full bg-gray-400" /> Shipping address</h3>{fullAddress.length > 0 ? <div className="space-y-1 text-sm leading-5 text-gray-700">{fullAddress.map((line: string, index: number) => <p key={`${line}-${index}`}>{line}</p>)}</div> : <p className="text-sm text-gray-500">Shipping address was not provided.</p>}</section>
              </div>

              <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between bg-gray-50 px-5 py-4"><h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500"><span className="h-2 w-2 rounded-full bg-gray-400" /> Order items</h3><span className="rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600">{currentItems.length || selectedSummary.items_count} {currentItems.length === 1 || selectedSummary.items_count === 1 ? "item" : "items"}</span></div>
                {currentItems.length > 0 ? <div className="divide-y divide-gray-200">{currentItems.map((item: any) => {
                  const imageSrc = item.media?.[0]?.original_url || item.purchasable?.media?.[0]?.original_url || item.thumbnail;
                  const attrs = item.meta_data?.attributes || [];
                  return <div key={item.id || item.description} className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-start"><div className="flex min-w-0 flex-1 items-center gap-4"><div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-gray-50">{imageSrc ? <Image src={imageSrc} alt="" fill unoptimized sizes="64px" className="object-cover" /> : <FiPackage className="text-gray-700" size={20} />}</div><div className="min-w-0"><p className="font-semibold text-gray-800">{item.description || item.name || "Product"}</p><div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">{item.sku && <span className="rounded bg-gray-100 px-2 py-0.5">SKU: {item.sku}</span>}{attrs.map((attribute: any) => <span key={`${attribute.name}-${attribute.value}`}>{attribute.name}: {attribute.value}</span>)}<span>{item.quantity || 1} × {item.unit_price || item.price || "—"}</span></div></div></div><p className="shrink-0 text-right font-semibold text-gray-800">{item.total_price || amount(Number(String(item.unit_price || 0).replace(/[^\d.-]/g, "")) * Number(item.quantity || 1))}</p></div>;
                })}</div> : <div className="px-5 py-8 text-sm text-gray-500">{selectedSummary.items_summary || "No item details available."}</div>}
                <div className="border-t border-gray-100 bg-white p-4 sm:p-5"><div className="ml-auto w-full max-w-[360px] rounded-md border border-gray-200 bg-gray-50 p-4"><h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Payment summary</h4><div className="space-y-2 text-sm"><div className="flex justify-between gap-4"><span className="text-gray-500">Subtotal</span><span className="font-medium text-gray-700">{order?.subtotal || amount(order?.total)}</span></div>{order?.discount_total && <div className="flex justify-between gap-4"><span className="text-gray-500">Discount</span><span className="font-medium text-red-600">−{amount(order.discount_total)}</span></div>}<div className="flex justify-between gap-4"><span className="text-gray-500">Delivery charge</span><span className="font-medium text-gray-700">{amount(shippingCharge)}</span></div><div className="flex justify-between border-t border-gray-200 pt-2.5 text-base"><span className="font-semibold text-gray-800">Total</span><span className="font-semibold text-gray-900">{amount(dueAmount)}</span></div><div className="flex justify-between rounded bg-emerald-50 px-2.5 py-2 text-sm"><span className="text-emerald-700">Paid amount</span><span className="font-semibold text-emerald-700">{amount(paidAmount)}</span></div><div className="flex justify-between rounded bg-rose-50 px-2.5 py-2 text-sm"><span className="text-rose-700">Due amount</span><span className="font-semibold text-rose-700">{amount(dueAmount)}</span></div></div></div></div>
              </section>

              <div className="flex justify-end"><Link href={`/admin/orders/${selectedId}`} className="text-sm font-medium text-blue-600 hover:text-blue-700">Open full order record →</Link></div>
            </>}
          </section>
        </div>
      </div>
    </div>
  );
}
