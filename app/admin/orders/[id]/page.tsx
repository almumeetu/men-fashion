"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Link from "next/link";
import {
  FiArrowLeft,
  FiPhone,
  FiMapPin,
  FiPackage,
  FiCreditCard,
  FiCalendar,
  FiUser,
  FiRefreshCw,
  FiTruck,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiXCircle,
} from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";

interface OrderDetail {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  amount_due: string;
  amount_paid: string;
  subtotal: string;
  total: string;
  discount_total: string;
  vat_total: string;
  created_at: string;
  updated_at: string;
  meta_data: any;
  items: OrderItem[];
  addresses: Address[];
  customer: Customer | null;
  payment: any[];
  state_histories: StateHistory[];
}

interface OrderItem {
  id: number;
  description: string;
  unit_price: string;
  total_price: string;
  quantity: number;
  uom: string;
  discount_total: string;
  meta_data: any;
}

interface Address {
  id: number;
  type: string;
  first_name: string;
  last_name: string;
  phone: string;
  address: string;
  area: string | null;
  city: string | null;
  state: string | null;
  postcode: string | null;
  landmark: string | null;
}

interface Customer {
  id: number;
  full_name: string;
  phone: string;
  email: string | null;
}

interface StateHistory {
  id: number;
  status: string;
  note: string;
  created_at: string;
  user?: { first_name: string; last_name: string | null };
}

const STATUS_FLOW = [
  { value: "order-placed", label: "New Order", icon: FiClock },
  { value: "processing", label: "Processing", icon: FiRefreshCw },
  { value: "shipping", label: "Shipping", icon: FiTruck },
  { value: "completed", label: "Completed", icon: FiCheckCircle },
  { value: "cancelled", label: "Cancelled", icon: FiXCircle },
];

const STATUS_COLOR_MAP: Record<string, { badge: string }> = {
  "order-placed": { badge: "bg-blue-100 text-blue-700 border-blue-200" },
  processing: { badge: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  shipping: { badge: "bg-purple-100 text-purple-700 border-purple-200" },
  completed: { badge: "bg-green-100 text-green-700 border-green-200" },
  cancelled: { badge: "bg-red-100 text-red-700 border-red-200" },
};

function StatusBadge({ status }: { status: string }) {
  const found = STATUS_FLOW.find((s) => s.value === status);
  const cls = STATUS_COLOR_MAP[status]?.badge || "bg-gray-100 text-gray-600 border-gray-200";
  return (
    <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${cls}`}>
      {found?.label || status}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500 w-32 shrink-0">{label}</span>
      <span className="text-sm font-medium text-gray-800 flex-1">{value || "—"}</span>
    </div>
  );
}

function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusNote, setStatusNote] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}`);
      if (!res.ok) throw new Error("Order not found");
      const json = await res.json();
      setOrder(json.data);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) fetchOrder();
  }, [orderId]);

  const handleStatusUpdate = async (newStatus: string) => {
    if (!order || order.status === newStatus) return;
    setStatusUpdating(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          note: statusNote || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Status update failed");
      setOrder((prev) => (prev ? { ...prev, status: newStatus } : prev));
      setStatusMsg({ type: "success", text: "Status updated successfully!" });
      setStatusNote("");
      setTimeout(() => fetchOrder(), 800);
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message || "Status update failed" });
    } finally {
      setStatusUpdating(false);
    }
  };

  const shippingAddress = order?.addresses?.find((a) => a.type === "shipping");
  const billingAddress = order?.addresses?.find((a) => a.type === "billing");
  const addressToShow = shippingAddress || billingAddress;
  const shippingCharge = order?.meta_data?.shipping_charge?.amount || 0;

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
              <Link href="/admin/orders" className="text-sm text-orange-500 hover:text-orange-600">
                Orders
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="bg-white rounded-xl h-32 animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="bg-white rounded-xl p-10 text-center shadow-sm">
                <p className="text-red-500 font-medium mb-4">{error}</p>
                <button
                  onClick={fetchOrder}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition flex items-center gap-2 mx-auto"
                >
                  <FiRefreshCw size={14} /> Try Again
                </button>
              </div>
            ) : order ? (
              <div className="space-y-4">
                {/* Order Header */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Order Number</p>
                      <h1 className="text-xl font-bold text-gray-800 font-mono tracking-wide">
                        {order.order_number}
                      </h1>
                      <p className="text-sm text-gray-400 mt-1 flex items-center gap-1.5">
                        <FiCalendar size={12} />
                        {formatDate(order.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <StatusBadge status={order.status} />
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium border ${
                          order.payment_status === "paid"
                            ? "bg-green-100 text-green-700 border-green-200"
                            : "bg-gray-100 text-gray-500 border-gray-200"
                        }`}
                      >
                        {order.payment_status === "paid" ? "Paid" : "Unpaid"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Delivery Status Update */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                    <FiTruck className="text-orange-500" size={16} />
                    <h2 className="font-semibold text-gray-700 text-sm">
                      Update Delivery Status
                    </h2>
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap gap-2 mb-4">
                      {STATUS_FLOW.map((s) => {
                        const isCurrent = order.status === s.value;
                        const cls = STATUS_COLOR_MAP[s.value]?.badge || "";
                        const Icon = s.icon;
                        return (
                          <button
                            key={s.value}
                            onClick={() => handleStatusUpdate(s.value)}
                            disabled={statusUpdating || isCurrent}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${
                              isCurrent
                                ? `${cls} cursor-default`
                                : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                            }`}
                          >
                            {statusUpdating && isCurrent ? (
                              <FiRefreshCw size={13} className="animate-spin" />
                            ) : (
                              <Icon size={13} />
                            )}
                            {s.label}
                            {isCurrent && (
                              <span className="ml-1 text-xs opacity-70">(current)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mb-3">
                      <label className="block text-xs font-medium text-gray-500 mb-1.5">
                        Note (optional)
                      </label>
                      <input
                        type="text"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="Reason for status change..."
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-transparent"
                      />
                    </div>

                    {statusMsg && (
                      <div
                        className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium ${
                          statusMsg.type === "success"
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {statusMsg.type === "success" ? (
                          <FiCheckCircle size={15} />
                        ) : (
                          <FiAlertCircle size={15} />
                        )}
                        {statusMsg.text}
                      </div>
                    )}

                    {/* State History */}
                    {order.state_histories && order.state_histories.length > 0 && (
                      <div className="mt-5">
                        <p className="text-xs font-medium text-gray-500 mb-3">Status History</p>
                        <div className="space-y-2">
                          {[...order.state_histories].reverse().map((h) => {
                            const found = STATUS_FLOW.find((s) => s.value === h.status);
                            const cls =
                              STATUS_COLOR_MAP[h.status]?.badge ||
                              "bg-gray-100 text-gray-600 border-gray-200";
                            return (
                              <div key={h.id} className="flex items-start gap-3 text-sm">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${cls}`}
                                >
                                  {found?.label || h.status}
                                </span>
                                <div className="flex-1 min-w-0">
                                  {h.note && (
                                    <p className="text-gray-600 text-xs truncate">{h.note}</p>
                                  )}
                                  <p className="text-gray-400 text-xs mt-0.5">
                                    {formatDate(h.created_at)}
                                    {h.user && (
                                      <> · {h.user.first_name} {h.user.last_name || ""}</>
                                    )}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Two Column */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Customer Info */}
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-700 flex items-center gap-2 mb-4 text-sm">
                      <FiUser className="text-orange-500" />
                      Customer Info
                    </h2>
                    <InfoRow
                      label="Name"
                      value={
                        addressToShow
                          ? `${addressToShow.first_name || ""} ${addressToShow.last_name || ""}`.trim()
                          : order.customer?.full_name
                      }
                    />
                    <InfoRow label="Phone" value={addressToShow?.phone || order.customer?.phone} />
                    <InfoRow label="Email" value={order.customer?.email} />
                  </div>

                  {/* Delivery Address */}
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-700 flex items-center gap-2 mb-4 text-sm">
                      <FiMapPin className="text-orange-500" />
                      Delivery Address
                    </h2>
                    {addressToShow ? (
                      <>
                        <InfoRow label="Address" value={addressToShow.address} />
                        <InfoRow label="Area" value={addressToShow.area} />
                        <InfoRow label="City" value={addressToShow.city} />
                        <InfoRow label="State / District" value={addressToShow.state} />
                        <InfoRow label="Landmark" value={addressToShow.landmark} />
                        <InfoRow label="Postcode" value={addressToShow.postcode} />
                        <div className="mt-3">
                          <a
                            href={`tel:${addressToShow.phone}`}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-sm font-medium transition"
                          >
                            <FiPhone size={14} />
                            Call {addressToShow.phone}
                          </a>
                        </div>
                      </>
                    ) : (
                      <p className="text-gray-400 text-sm">No address found</p>
                    )}
                  </div>
                </div>

                {/* Order Items */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="px-5 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-700 flex items-center gap-2 text-sm">
                      <FiPackage className="text-orange-500" />
                      Order Items ({order.items?.length || 0})
                    </h2>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {(order.items || []).map((item) => {
                      const attrs: { name: string; value: string }[] =
                        item.meta_data?.attributes || [];
                      return (
                        <div key={item.id} className="px-5 py-4">
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex-1">
                              <p className="font-medium text-gray-800 text-sm">
                                {item.description}
                              </p>
                              {attrs.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-1.5">
                                  {attrs.map((attr) => (
                                    <span
                                      key={attr.name}
                                      className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs"
                                    >
                                      {attr.name}: {attr.value}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <p className="text-xs text-gray-400 mt-1">
                                Qty: {item.quantity} {item.uom} · Unit Price: {item.unit_price}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-semibold text-gray-800">{item.total_price}</p>
                              {item.discount_total &&
                                item.discount_total !== "BDT\u00a00.00" && (
                                  <p className="text-xs text-green-600 mt-0.5">
                                    Discount: -{item.discount_total}
                                  </p>
                                )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Summary */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                  <h2 className="font-semibold text-gray-700 flex items-center gap-2 mb-4 text-sm">
                    <FiCreditCard className="text-orange-500" />
                    Payment Summary
                  </h2>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Subtotal</span>
                      <span className="font-medium text-gray-700">{order.subtotal}</span>
                    </div>
                    {order.discount_total && order.discount_total !== "BDT\u00a00.00" && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Discount</span>
                        <span className="font-medium text-green-600">-{order.discount_total}</span>
                      </div>
                    )}
                    {shippingCharge > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Delivery Charge</span>
                        <span className="font-medium text-gray-700">৳{shippingCharge}</span>
                      </div>
                    )}
                    {order.vat_total && order.vat_total !== "BDT\u00a00.00" && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">VAT</span>
                        <span className="font-medium text-gray-700">{order.vat_total}</span>
                      </div>
                    )}
                    <div className="border-t border-gray-100 pt-2.5 flex justify-between">
                      <span className="font-semibold text-gray-800">Amount Due</span>
                      <span className="font-bold text-orange-600 text-base">{order.amount_due}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Amount Paid</span>
                      <span className="font-medium text-gray-700">{order.amount_paid}</span>
                    </div>
                  </div>
                </div>

                {/* Device Info */}
                {order.meta_data?.device_info && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-700 text-sm mb-3">Device Info</h2>
                    <div className="flex flex-wrap gap-2">
                      {order.meta_data.device_info.os && (
                        <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                          OS: {order.meta_data.device_info.os}
                        </span>
                      )}
                      {order.meta_data.device_info.device_name && (
                        <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                          Device: {order.meta_data.device_info.device_name}
                        </span>
                      )}
                      {order.meta_data.device_info.ip && (
                        <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-mono">
                          IP: {order.meta_data.device_info.ip}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </AdminGuard>
  );
}
