import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

type RouteContext = { params: Promise<{ resource: string; id: string }> };
const CATALOG_KINDS = new Set(["brands", "categories", "suppliers", "tags", "units"]);
const ORDER_STATUSES = new Set(["order-placed", "processing", "shipping", "completed", "returned", "cancelled"]);

export async function GET(_request: Request, { params }: RouteContext) {
  const { resource, id } = await params;
  if (resource !== "orders") return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ message: "Order not found." }, { status: 404 });
    return NextResponse.json({
      data: {
        ...data,
        addresses: [data.billing_address, data.shipping_address],
        payment: Array.isArray(data.payment) ? data.payment : [data.payment],
      },
    });
  } catch (error) {
    console.error("Could not load order:", error);
    return NextResponse.json({ message: "Could not load order." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { resource, id } = await params;
  const { response } = await requireAdmin();
  if (response) return response;
  const supabase = createSupabaseAdminClient();

  try {
    if (resource === "orders") {
      const payload = await request.json();
      const status = String(payload.status || "");
      if (!ORDER_STATUSES.has(status)) {
        return NextResponse.json({ message: "Invalid order status." }, { status: 400 });
      }

      const { data, error } = await supabase.rpc("update_store_order_status", {
        target_order_id: Number(id),
        next_status: status,
        status_note: String(payload.note || ""),
      });
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (CATALOG_KINDS.has(resource)) {
      const payload = await request.json() as Record<string, unknown>;
      const supabasePayload = {
        kind: resource,
        slug: typeof payload.slug === "string" ? payload.slug : null,
        data: payload,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("catalog_items")
        .update(supabasePayload)
        .eq("id", id)
        .eq("kind", resource)
        .select("id, kind, slug, data, created_at")
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ message: "Catalog entry not found." }, { status: 404 });
      return NextResponse.json({ data: { ...data.data, id: data.id, kind: data.kind, slug: data.slug, created_at: data.created_at } });
    }
    return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  } catch (error) {
    console.error(`Could not update ${resource} record:`, error);
    return NextResponse.json({ message: "Could not update record." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { resource, id } = await params;
  const { response } = await requireAdmin();
  if (response) return response;
  if (!CATALOG_KINDS.has(resource)) {
    return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("catalog_items").delete().eq("id", id).eq("kind", resource);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`Could not delete ${resource} record:`, error);
    return NextResponse.json({ message: "Could not delete record." }, { status: 500 });
  }
}

