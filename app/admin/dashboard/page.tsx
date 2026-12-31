"use client";
import { useEffect, useState } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Link from "next/link";
import {
  FiShoppingCart,
  FiTrendingUp,
  FiClock,
  FiCheckCircle,
  FiRefreshCw,
  FiArrowRight,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface DashboardStats {
  totalOrders: number;
  todayOrders: number;
  newOrders: number;
  processingOrders: number;
  totalRevenue: number;
  recentOrders: RecentOrder[];
  loading: boolean;
}

interface RecentOrder {
  id: number;
  order_number: string;
  status: string;
  amount_due: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
}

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

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    todayOrders: 0,
    newOrders: 0,
    processingOrders: 0,
    totalRevenue: 0,
    recentOrders: [],
    loading: true,
  });
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchStats = async () => {
    setStats((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/orders?per_page=50&page=1`);
      const json = await res.json();
      const data = json.data;
      const orders: any[] = data.data || [];
      const total: number = data.total || 0;

      const today = new Date().toDateString();
      const todayOrders = orders.filter(
        (o) => new Date(o.created_at).toDateString() === today
      ).length;

      const newOrders = orders.filter((o) => o.status === "order-placed").length;
      const processingOrders = orders.filter((o) => o.status === "processing").length;

      const totalRevenue = orders.reduce((sum, o) => {
        const raw = String(o.amount_due || "0").replace(/[^\d.]/g, "");
        return sum + (parseFloat(raw) || 0);
      }, 0);

      const recentOrders: RecentOrder[] = orders.slice(0, 8).map((o) => {
        const addr = Array.isArray(o.addresses) ? o.addresses[0] : null;
        return {
          id: o.id,
          order_number: o.order_number,
          status: o.status,
          amount_due: o.amount_due,
          created_at: o.created_at,
          customer_name: addr
            ? `${addr.first_name || ""} ${addr.last_name || ""}`.trim()
            : o.customer?.full_name || "Unknown",
          customer_phone: addr?.phone || o.customer?.phone || "—",
        };
      });

      setStats({
        totalOrders: total,
        todayOrders,
        newOrders,
        processingOrders,
        totalRevenue,
        recentOrders,
        loading: false,
      });
      setLastRefresh(new Date());
    } catch {
      setStats((s) => ({ ...s, loading: false }));
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    {
      label: "Total Orders",
      value: stats.totalOrders,
      icon: <FiShoppingCart />,
      lightColor: "bg-blue-50 text-blue-600",
    },
    {
      label: "Today's Orders",
      value: stats.todayOrders,
      icon: <FiTrendingUp />,
      lightColor: "bg-green-50 text-green-600",
    },
    {
      label: "New Orders",
      value: stats.newOrders,
      icon: <FiClock />,
      lightColor: "bg-orange-50 text-orange-600",
    },
    {
      label: "Processing",
      value: stats.processingOrders,
      icon: <FiCheckCircle />,
      lightColor: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-gray-100">
        <AdminSidebar />

        <main className="flex-1 md:ml-56 pt-16 md:pt-0">
          <div className="px-4 md:px-6 py-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-gray-800">
                  Dashboard
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Last updated:{" "}
                  {lastRefresh.toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <button
                onClick={fetchStats}
                disabled={stats.loading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
              >
                <FiRefreshCw
                  className={stats.loading ? "animate-spin" : ""}
                  size={14}
                />
                Refresh
              </button>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-white rounded-xl p-5 shadow-sm border border-gray-100"
                >
                  <div
                    className={`w-10 h-10 rounded-lg ${card.lightColor} flex items-center justify-center text-lg mb-3`}
                  >
                    {card.icon}
                  </div>
                  {stats.loading ? (
                    <div className="h-8 w-16 bg-gray-100 rounded animate-pulse mb-1" />
                  ) : (
                    <p className="text-2xl font-bold text-gray-800">{card.value.toLocaleString()}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
                </div>
              ))}
            </div>

            {/* Revenue Banner */}
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-5 mb-6 shadow-sm text-white">
              <p className="text-sm font-medium opacity-90 mb-1">
                Estimated Total Revenue (first 50 orders)
              </p>
              {stats.loading ? (
                <div className="h-9 w-40 bg-white/20 rounded animate-pulse" />
              ) : (
                <p className="text-3xl font-bold">
                  ৳ {stats.totalRevenue.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </p>
              )}
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-800">Recent Orders</h2>
                <Link
                  href="/admin/orders"
                  className="text-sm text-orange-500 hover:text-orange-600 flex items-center gap-1 font-medium"
                >
                  View All <FiArrowRight size={14} />
                </Link>
              </div>

              {stats.loading ? (
                <div className="p-5 space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : stats.recentOrders.length === 0 ? (
                <div className="p-10 text-center text-gray-400">No orders found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="text-left px-5 py-3 font-medium text-gray-500">Order #</th>
                        <th className="text-left px-5 py-3 font-medium text-gray-500 hidden sm:table-cell">Customer</th>
                        <th className="text-left px-5 py-3 font-medium text-gray-500">Status</th>
                        <th className="text-right px-5 py-3 font-medium text-gray-500">Total</th>
                        <th className="text-right px-5 py-3 font-medium text-gray-500 hidden md:table-cell">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {stats.recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-5 py-3.5">
                            <Link
                              href={`/admin/orders/${order.id}`}
                              className="font-medium text-orange-600 hover:text-orange-700 font-mono text-xs"
                            >
                              {order.order_number}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 hidden sm:table-cell">
                            <p className="font-medium text-gray-700">{order.customer_name || "—"}</p>
                            <p className="text-xs text-gray-400 font-mono">{order.customer_phone}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right font-medium text-gray-700">
                            {order.amount_due}
                          </td>
                          <td className="px-5 py-3.5 text-right text-gray-400 text-xs hidden md:table-cell">
                            {formatDate(order.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </AdminGuard>
  );
}
