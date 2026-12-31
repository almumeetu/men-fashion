import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { listSupabaseProducts } from "@/lib/supabase/products";
import { normalizeProductData } from "@/lib/supabase/product-data";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

function errorResponse(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  console.error(fallback, error);
  return NextResponse.json({ message }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    const adminAccess = await requireAdmin();
    if (adminAccess.response?.status === 500) return adminAccess.response;
    const admin = !adminAccess.response;
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get("page") || 1));
    const perPage = Math.min(1000, Math.max(1, Number(params.get("per_page") || 100)));
    const search = (params.get("search") || "").trim().toLowerCase();
    const status = params.get("status") || "";
    let products = await listSupabaseProducts({ publicOnly: !admin, limit: 1000 });

    if (status) products = products.filter((product) => product.status === status);
    if (search) {
      products = products.filter((product) =>
        `${(product.name as { en?: string } | undefined)?.en || ""} ${product.slug || ""}`.toLowerCase().includes(search),
      );
    }

    const total = products.length;
    const pageItems = products.slice((page - 1) * perPage, page * perPage);
    return NextResponse.json({
      data: {
        data: pageItems,
        current_page: page,
        last_page: Math.max(1, Math.ceil(total / perPage)),
        per_page: perPage,
        total,
      },
    });
  } catch (error) {
    return errorResponse(error, "Could not load products.");
  }
}

export async function POST(request: Request) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const supabase = createSupabaseAdminClient();
    const contentType = request.headers.get("content-type") || "";
    let payload: Record<string, unknown>;
    let files: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const encodedPayload = form.get("payload");
      if (typeof encodedPayload !== "string") {
        return NextResponse.json({ message: "Product data is required." }, { status: 400 });
      }
      payload = JSON.parse(encodedPayload);
      files = form.getAll("media[]").filter((file): file is File => file instanceof File);
    } else {
      payload = await request.json();
    }

    if (!String(payload.name && typeof payload.name === "object" ? (payload.name as { en?: string }).en : payload.name || "").trim()) {
      return NextResponse.json({ message: "Product name is required." }, { status: 400 });
    }
    const totalMediaSize = files.reduce((total, file) => total + file.size, 0);
    if (files.some((file) => !file.type.startsWith("image/")) || totalMediaSize > 4 * 1024 * 1024) {
      return NextResponse.json({ message: "Product images must be images totaling no more than 4 MB." }, { status: 400 });
    }

    const slug = String(payload.slug || "").trim();
    if (!slug) return NextResponse.json({ message: "Product slug is required." }, { status: 400 });

    const { data: inserted, error: insertError } = await supabase
      .from("products")
      .insert({ slug, status: String(payload.status || "draft"), is_active: false, data: {} })
      .select("id")
      .single();
    if (insertError) {
      return NextResponse.json(
        { message: insertError.code === "23505" ? "A product with this slug already exists." : insertError.message },
        { status: insertError.code === "23505" ? 409 : 400 },
      );
    }

    const media = Array.isArray(payload.media) ? [...payload.media] : [];
    const uploadedPaths: string[] = [];
    for (const [index, file] of files.entries()) {
      const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
      const path = `${inserted.id}/${crypto.randomUUID()}-${index}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("product-media")
        .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploadError) {
        if (uploadedPaths.length) await supabase.storage.from("product-media").remove(uploadedPaths);
        await supabase.from("products").delete().eq("id", inserted.id);
        return NextResponse.json({ message: `Could not upload product image: ${uploadError.message}` }, { status: 400 });
      }
      uploadedPaths.push(path);
      const { data: publicUrl } = supabase.storage.from("product-media").getPublicUrl(path);
      media.push({ original_url: publicUrl.publicUrl, collection_name: "images", order_column: media.length + 1 });
    }

    const productData = normalizeProductData({ ...payload, media }, Number(inserted.id));
    const { error: updateError } = await supabase
      .from("products")
      .update({ data: productData, status: productData.status, is_active: productData.is_active })
      .eq("id", inserted.id);
    if (updateError) {
      if (uploadedPaths.length) await supabase.storage.from("product-media").remove(uploadedPaths);
      await supabase.from("products").delete().eq("id", inserted.id);
      return NextResponse.json({ message: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ data: productData }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Could not create product.");
  }
}
