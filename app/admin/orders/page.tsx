"use client";
import { useEffect, useState, useCallback } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Link from "next/link";
import {
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface Order {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  amount_due: string;
  total: string;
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

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "order-placed", label: "New Order" },
  { value: "processing", label: "Processing" },
  { value: "shipping", label: "Shipping" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  "order-placed": { label: "New Order", cls: "bg-blue-100 text-blue-700" },
  processing: { label: "Processing", cls: "bg-yellow-100 text-yellow-700" },
  shipping: { label: "Shipping", cls: "bg-purple-100 text-purple-700" },
  completed: { label: "Completed", cls: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] || { label: status, cls: "bg-gray-100 text-gray-600" };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  if (status === "paid") {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
        Paid
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
      Unpaid
    </span>
  );
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        per_page: "15",
      });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`${API_BASE_URL}/orders?${params}`);
      const json = await res.json();
      const data = json.data;
      const rawOrders: any[] = data.data || [];

      const mapped: Order[] = rawOrders.map((o) => {
        const addr = Array.isArray(o.addresses) ? o.addresses[0] : null;
        const items: any[] = o.items || [];
        const itemsSummary = items
          .map((it: any) => it.description || "")
          .filter(Boolean)
          .join(", ");

        return {
          id: o.id,
          order_number: o.order_number,
          status: o.status,
          payment_status: o.payment_status,
          amount_due: o.amount_due,
          total: o.total,
          created_at: o.created_at,
          customer_name: addr
            ? `${addr.first_name || ""} ${addr.last_name || ""}`.trim()
            : o.customer?.full_name || "—",
          customer_phone: addr?.phone || o.customer?.phone || "—",
          items_count: items.length,
          items_summary: itemsSummary,
        };
      });

      setOrders(mapped);
      setPagination({
        currentPage: data.current_page,
        lastPage: data.last_page,
        perPage: data.per_page,
        total: data.total,
      });
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
  };

  const totalPages = pagination.lastPage;
  const from = (pagination.currentPage - 1) * pagination.perPage + 1;
  const to = Math.min(pagination.currentPage * pagination.perPage, pagination.total);

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-gray-100">
        <AdminSidebar />

        <main className="flex-1 md:ml-56 pt-16 md:pt-0">
          <div className="px-4 md:px-6 py-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-gray-800">Orders</h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Total{" "}
                  <span className="font-semibold text-gray-700">
                    {pagination.total.toLocaleString()}
                  </span>{" "}
                  orders
                </p>
              </div>
              <button
                onClick={fetchOrders}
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
                      placeholder="Search by order number or phone..."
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
                    <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="p-16 text-center text-gray-400">
                  <FiSearch size={40} className="mx-auto mb-3 opacity-30" />
                  <p>No orders found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Order #</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Customer</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Items</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Payment</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-500">Total</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Date</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-4">
                            <span className="font-mono text-xs font-semibold text-gray-700">
                              {order.order_number}
                            </span>
                          </td>
                          <td className="px-4 py-4 hidden sm:table-cell">
                            <p className="font-medium text-gray-700 text-sm">{order.customer_name}</p>
                            <p className="text-xs text-gray-400 font-mono mt-0.5">{order.customer_phone}</p>
                          </td>
                          <td className="px-4 py-4 hidden lg:table-cell">
                            <p className="text-xs text-gray-500 max-w-[180px] truncate">
                              {order.items_summary || `${order.items_count} item(s)`}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="px-4 py-4 hidden md:table-cell">
                            <PaymentBadge status={order.payment_status} />
                          </td>
                          <td className="px-4 py-4 text-right">
                            <span className="font-semibold text-gray-800">{order.amount_due}</span>
                          </td>
                          <td className="px-4 py-4 text-right text-xs text-gray-400 hidden md:table-cell">
                            {formatDate(order.created_at)}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <Link
                              href={`/admin/orders/${order.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg text-xs font-medium transition"
                            >
                              <FiEye size={12} />
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {!loading && orders.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-4 border-t border-gray-100 gap-3">
                  <p className="text-sm text-gray-500">
                    Showing {from}–{to} of {pagination.total.toLocaleString()} orders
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
