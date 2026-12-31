import { NextResponse } from "next/server";
import { normalizeStorefrontSettings } from "@/lib/storeSettings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/requireAdmin";
import { listSupabaseOrders } from "@/lib/supabase/orders";

type RouteContext = { params: Promise<{ resource: string }> };
const CATALOG_KINDS = new Set(["brands", "categories", "suppliers", "tags", "units"]);

function errorResponse(error: unknown, fallback: string) {
  console.error(fallback, error);
  return NextResponse.json({ message: error instanceof Error ? error.message : fallback }, { status: 500 });
}

function catalogResponse(row: { id: number; kind: string; slug: string | null; data: Record<string, unknown>; created_at: string }) {
  return { ...row.data, id: row.id, kind: row.kind, slug: row.slug, created_at: row.created_at };
}

export async function GET(request: Request, { params }: RouteContext) {
  const { resource } = await params;

  try {
    const supabase = createSupabaseAdminClient();
    if (resource === "settings") {
      const { data, error } = await supabase.from("store_settings").select("data").eq("id", true).maybeSingle();
      if (error) throw error;
      return NextResponse.json({ data: data?.data || {} });
    }

    if (resource === "orders") {
      const { response } = await requireAdmin();
      if (response) return response;
      const params = new URL(request.url).searchParams;
      const page = Math.max(1, Number(params.get("page") || 1));
      const perPage = Math.min(100, Math.max(1, Number(params.get("per_page") || 15)));
      const result = await listSupabaseOrders({
        page,
        perPage,
        status: params.get("status") || "",
        paymentStatus: params.get("payment_status") || "",
        search: params.get("search") || "",
      });
      return NextResponse.json({ data: result });
    }

    if (!CATALOG_KINDS.has(resource)) {
      return NextResponse.json({ message: "Resource not found." }, { status: 404 });
    }
    const { response } = await requireAdmin();
    if (response) return response;

    const { data, error } = await supabase
      .from("catalog_items")
      .select("id, kind, slug, data, created_at")
      .eq("kind", resource)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ data: (data || []).map(catalogResponse) });
  } catch (error) {
    return errorResponse(error, `Could not load ${resource}.`);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const { resource } = await params;
  try {
    const supabase = createSupabaseAdminClient();
    const payload = await request.json() as Record<string, unknown>;
    if (resource === "orders") {
      const { billing_address, shipping_address, purchasable, meta_data } = payload as {
        billing_address?: Record<string, unknown>;
        shipping_address?: Record<string, unknown>;
        purchasable?: Array<Record<string, unknown>>;
        meta_data?: Record<string, unknown>;
      };
      if (!billing_address?.first_name || !billing_address.phone || !shipping_address?.address) {
        return NextResponse.json({ message: "Name, phone, and delivery address are required." }, { status: 400 });
      }
      if (!Array.isArray(purchasable) || purchasable.length === 0) {
        return NextResponse.json({ message: "At least one product is required." }, { status: 400 });
      }

      const { data: settingsRow, error: settingsError } = await supabase
        .from("store_settings")
        .select("data")
        .eq("id", true)
        .maybeSingle();
      if (settingsError) throw settingsError;
      const settings = normalizeStorefrontSettings(settingsRow?.data || {});
      const shippingInfo = Array.isArray(meta_data?.additional_amount_breakdown)
        ? (meta_data.additional_amount_breakdown as Array<Record<string, unknown>>).find((item) => item.key === "additional_amount")
        : undefined;
      const shippingCharge = Number(shippingInfo?.amount || 0);
      const allowedShippingCharges = [
        settings.dhakaCityPrice,
        settings.dhakaSuburbsPrice,
        settings.outsideDhakaPrice,
      ];
      if (!Number.isFinite(shippingCharge) || !allowedShippingCharges.includes(shippingCharge)) {
        return NextResponse.json({ message: "Invalid delivery charge." }, { status: 400 });
      }

      const orderItems: Record<string, unknown>[] = [];
      const persistedPurchasables: Record<string, unknown>[] = [];
      const variantUpdates: Record<string, number>[] = [];
      let subtotal = 0;
      for (const entry of purchasable) {
        const variantId = Number(entry.id);
        const quantity = Number(entry.quantity);
        if (!Number.isSafeInteger(variantId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
          return NextResponse.json({ message: "Invalid product quantity." }, { status: 400 });
        }
        const productId = Math.floor(variantId / 1000);
        const { data: productRow, error: productError } = await supabase
          .from("products")
          .select("id, slug, status, is_active, data")
          .eq("id", productId)
          .eq("status", "published")
          .eq("is_active", true)
          .maybeSingle();
        if (productError) throw productError;
        const product = productRow?.data as Record<string, unknown> | undefined;
        const variants = Array.isArray(product?.variants) ? product.variants as Record<string, unknown>[] : [];
        const variant = variants.find((candidate) => Number(candidate.id) === variantId);
        if (!productRow || !variant || variant.is_active === false) {
          return NextResponse.json({ message: "One of the selected products is unavailable." }, { status: 400 });
        }
        const stock = Number(variant.total_stock_count || 0);
        if (variant.purchasable !== "always" && stock < quantity) {
          return NextResponse.json({ message: "One of the selected products is out of stock." }, { status: 400 });
        }
        const unitPrices = Array.isArray(variant.unit_prices) ? variant.unit_prices as Record<string, unknown>[] : [];
        const basePrice = unitPrices.find((item) => item.is_base) || unitPrices[0];
        const retailValue = basePrice?.retail_price && typeof basePrice.retail_price === "object"
          ? Number((basePrice.retail_price as { value?: unknown }).value)
          : Number(basePrice?.retail_price);
        const discountValue = Number(basePrice?.discount_price || variant.discount_price || 0);
        const unitPrice = discountValue > 0 ? discountValue : retailValue;
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
          return NextResponse.json({ message: "A selected product has no valid price." }, { status: 400 });
        }

        const productName = (product?.name as { en?: string } | undefined)?.en || productRow.slug;
        const optionValues = Array.isArray(variant.option_values)
          ? (variant.option_values as Array<{ option_name?: { en?: string }; name?: { en?: string } }>)
          : [];
        const optionDescription = optionValues
          .map((option) => `${option.option_name?.en || "Option"}: ${option.name?.en || ""}`)
          .filter(Boolean)
          .join(", ");
        const itemTotal = unitPrice * quantity;
        subtotal += itemTotal;
        orderItems.push({
          id: variantId,
          description: `${productName}${optionDescription ? ` (${optionDescription})` : ""}`,
          unit_price: unitPrice.toFixed(2),
          total_price: itemTotal.toFixed(2),
          quantity,
          uom: String(entry.uom || settings.uomCode),
          discount_total: "0.00",
          meta_data: { product_id: productRow.id, variant_id: variantId },
        });
        variantUpdates.push({ product_id: productRow.id, variant_id: variantId, quantity });
        persistedPurchasables.push({
          id: variantId,
          quantity,
          discount_should_apply: true,
          order_quantity: quantity,
          uom_id: Number(entry.uom_id || settings.uomId),
          uom: String(entry.uom || settings.uomCode),
          order_uom_id: Number(entry.order_uom_id || settings.uomId),
          order_uom: String(entry.order_uom || settings.uomCode),
          batch_id: null,
        });
      }

      const amountDue = subtotal + shippingCharge;
      const submittedAmount = Number(payload.amount_due);
      if (!Number.isFinite(submittedAmount) || Math.abs(submittedAmount - amountDue) > 0.01) {
        return NextResponse.json({ message: "Order total does not match product prices." }, { status: 400 });
      }
      const orderMeta = {
        ...meta_data,
        shipping_charge: { amount: shippingCharge },
      };
      const { data: createdOrder, error: createError } = await supabase.rpc("place_store_order", {
        payload: {
          amount_due: amountDue,
          billing_address,
          shipping_address,
          payment: payload.payment || {},
          purchasable: persistedPurchasables,
          items: orderItems,
          meta_data: orderMeta,
          variant_updates: variantUpdates,
        },
      });
      if (createError) {
        const expectedErrors: Record<string, { message: string; status: number }> = {
          "A selected product is no longer available.": { message: "One of the selected products is unavailable.", status: 409 },
          "A selected product variant is inactive.": { message: "One of the selected products is unavailable.", status: 409 },
          "A selected product variant is out of stock.": { message: "One of the selected products is out of stock.", status: 409 },
          "A selected product variant no longer exists.": { message: "One of the selected products is unavailable.", status: 409 },
        };
        const expected = expectedErrors[createError.message];
        if (expected) {
          return NextResponse.json({ message: expected.message }, { status: expected.status });
        }
        console.error("Could not place order:", createError.message);
        return NextResponse.json({ message: "Could not place the order. Please try again." }, { status: 500 });
      }
      return NextResponse.json({ data: createdOrder }, { status: 201 });
    }

    const { response } = await requireAdmin();
    if (response) return response;
    if (!CATALOG_KINDS.has(resource)) {
      return NextResponse.json({ message: "Resource not found." }, { status: 404 });
    }

    const nameValue = payload.name && typeof payload.name === "object"
      ? (payload.name as { en?: unknown }).en
      : payload.name;
    if (!String(nameValue || "").trim()) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 });
    }
    const slug = typeof payload.slug === "string" ? payload.slug : null;
    const { data, error } = await supabase
      .from("catalog_items")
      .insert({ kind: resource, slug, data: payload })
      .select("id, kind, slug, data, created_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ data: catalogResponse(data) }, { status: 201 });
  } catch (error) {
    if (resource === "orders") {
      console.error("Could not place order:", error);
      return NextResponse.json({ message: "Could not place the order. Please try again." }, { status: 500 });
    }
    return errorResponse(error, `Could not create ${resource} entry.`);
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { resource } = await params;
  if (resource !== "settings") {
    return NextResponse.json({ message: "Resource not found." }, { status: 404 });
  }
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const payload = await request.json();
    const normalized = normalizeStorefrontSettings(payload);
    const settings = {
      brand_name: normalized.brandName,
      product_series: normalized.productSeries,
      logo_src: normalized.logoSrc,
      helpline_phone: normalized.helplinePhone,
      whatsapp_phone: normalized.whatsappPhone,
      whatsapp_text: normalized.whatsappText,
      whatsapp_link: normalized.whatsappLink,
      order_title: normalized.orderTitle,
      order_subtitle: normalized.orderSubtitle,
      order_button_text: normalized.orderButtonText,
      shipping_dhaka_city_label: normalized.dhakaCityLabel,
      shipping_dhaka_city_price: normalized.dhakaCityPrice,
      shipping_dhaka_suburbs_label: normalized.dhakaSuburbsLabel,
      shipping_dhaka_suburbs_price: normalized.dhakaSuburbsPrice,
      shipping_outside_dhaka_label: normalized.outsideDhakaLabel,
      shipping_outside_dhaka_price: normalized.outsideDhakaPrice,
      customer_id: normalized.customerId,
      channel_id: normalized.channelId,
      branch_id: normalized.branchId,
      organization_id: normalized.organizationId,
      uom_id: normalized.uomId,
      uom_code: normalized.uomCode,
    };
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from("store_settings")
      .upsert({ id: true, data: settings, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw error;
    return NextResponse.json({ data: settings });
  } catch (error) {
    return errorResponse(error, "Could not save store settings.");
  }
}

