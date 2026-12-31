import "server-only";
import { createSupabaseAdminClient } from "./admin";

export async function listSupabaseOrders({
  page = 1,
  perPage = 15,
  status = "",
  paymentStatus = "",
  search = "",
}: {
  page?: number;
  perPage?: number;
  status?: string;
  paymentStatus?: string;
  search?: string;
}) {
  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from("orders")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (paymentStatus) query = query.eq("payment_status", paymentStatus);
  const start = (page - 1) * perPage;
  query = search ? query.range(0, 4999) : query.range(start, start + perPage - 1);

  const { data, error, count } = await query;
  if (error) throw new Error(`Could not load orders: ${error.message}`);

  const orders = (data || []).map((order) => {
    const billing = order.billing_address as Record<string, unknown>;
    const shipping = order.shipping_address as Record<string, unknown>;
    const items = order.items as Record<string, unknown>[];
    return {
      ...order,
      addresses: [billing, shipping],
      items,
    };
  });

  const filtered = search
    ? orders.filter((order) => {
        const addresses = order.addresses as Record<string, unknown>[];
        const customer = addresses.map((address) =>
          [address.first_name, address.last_name, address.phone].join(" "),
        ).join(" ");
        return `${order.order_number} ${customer}`.toLowerCase().includes(search.toLowerCase());
      })
    : orders;
  const filteredTotal = search ? filtered.length : count || 0;

  return {
    data: search ? filtered.slice(start, start + perPage) : filtered,
    current_page: page,
    last_page: Math.max(1, Math.ceil(filteredTotal / perPage)),
    per_page: perPage,
    total: filteredTotal,
  };
}
