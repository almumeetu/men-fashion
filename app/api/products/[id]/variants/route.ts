import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeProductData } from "@/lib/supabase/product-data";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!row) return NextResponse.json({ message: "Product not found." }, { status: 404 });

    const payload = await request.json();
    const existing = (row.data.variants || []) as Record<string, unknown>[];
    const variants = [...existing, payload];
    const productData = normalizeProductData({ ...row.data, variants }, Number(row.id));
    const { error: updateError } = await supabase
      .from("products")
      .update({ data: productData, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (updateError) throw updateError;
    return NextResponse.json({ data: productData.variants.at(-1) }, { status: 201 });
  } catch (error) {
    console.error("Could not create variant:", error);
    return NextResponse.json({ message: "Could not create variant." }, { status: 500 });
  }
}
