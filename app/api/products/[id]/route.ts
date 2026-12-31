import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeProductData } from "@/lib/supabase/product-data";
import { getSupabaseProduct } from "@/lib/supabase/products";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const access = await requireAdmin();
    if (access.response?.status === 500) return access.response;
    const product = await getSupabaseProduct(id);
    if (!product || (access.response && (product.status !== "published" || product.is_active !== true))) {
      return NextResponse.json({ message: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ data: product });
  } catch (error) {
    console.error("Could not load product:", error);
    return NextResponse.json({ message: "Could not load product." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { data: row, error: readError } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    if (readError) throw readError;
    if (!row) return NextResponse.json({ message: "Product not found." }, { status: 404 });

    const payload = await request.json();
    const productData = normalizeProductData(payload, Number(row.id), row.data);
    const { data, error } = await supabase
      .from("products")
      .update({
        slug: productData.slug,
        status: productData.status,
        is_active: productData.is_active,
        data: productData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .single();
    if (error) {
      return NextResponse.json(
        { message: error.code === "23505" ? "A product with this slug already exists." : error.message },
        { status: error.code === "23505" ? 409 : 400 },
      );
    }
    return NextResponse.json({ data: { ...productData, id: data.id } });
  } catch (error) {
    console.error("Could not update product:", error);
    return NextResponse.json({ message: error instanceof Error ? error.message : "Could not update product." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not delete product:", error);
    return NextResponse.json({ message: "Could not delete product." }, { status: 500 });
  }
}

