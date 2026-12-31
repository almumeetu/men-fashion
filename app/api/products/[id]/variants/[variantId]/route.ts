import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeProductData } from "@/lib/supabase/product-data";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

type RouteContext = { params: Promise<{ id: string; variantId: string }> };

async function updateVariant(request: Request, context: RouteContext, remove: boolean) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id, variantId } = await context.params;
    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!row) return NextResponse.json({ message: "Product not found." }, { status: 404 });

    const currentVariants = (row.data.variants || []) as Record<string, unknown>[];
    const found = currentVariants.some((variant) => String(variant.id) === variantId);
    if (!found) return NextResponse.json({ message: "Variant not found." }, { status: 404 });
    const patch = remove ? null : await request.json();
    const variants = currentVariants
      .filter((variant) => !remove || String(variant.id) !== variantId)
      .map((variant) => String(variant.id) === variantId ? { ...variant, ...patch } : variant);
    const productData = normalizeProductData({ ...row.data, variants }, Number(row.id));
    const { error: updateError } = await supabase
      .from("products")
      .update({ data: productData, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (updateError) throw updateError;
    return NextResponse.json({ data: productData });
  } catch (error) {
    console.error(remove ? "Could not delete variant:" : "Could not update variant:", error);
    return NextResponse.json({ message: remove ? "Could not delete variant." : "Could not update variant." }, { status: 500 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  return updateVariant(request, context, false);
}

export async function DELETE(request: Request, context: RouteContext) {
  return updateVariant(request, context, true);
}
