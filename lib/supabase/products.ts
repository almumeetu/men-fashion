import "server-only";
import { createSupabaseAdminClient } from "./admin";

type ProductRow = {
  id: number;
  slug: string;
  status: string;
  is_active: boolean;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

function languageValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "en" in value) {
    const english = (value as { en?: unknown }).en;
    return typeof english === "string" ? english : "";
  }
  return "";
}

export async function listSupabaseProducts({
  publicOnly = false,
  limit = 1000,
}: {
  publicOnly?: boolean;
  limit?: number;
} = {}) {
  const supabase = createSupabaseAdminClient();
  let query = supabase.from("products").select("*").order("created_at", { ascending: false }).limit(limit);
  if (publicOnly) query = query.eq("status", "published").eq("is_active", true);

  const { data: rows, error } = await query;
  if (error) throw new Error(`Could not load products: ${error.message}`);

  return serializeProductRows(supabase, (rows || []) as ProductRow[]);
}

async function serializeProductRows(supabase: ReturnType<typeof createSupabaseAdminClient>, rows: ProductRow[]) {
  const productRows = rows;
  const ids = [...new Set(productRows.flatMap((row) => {
    const brandId = row.data.brand_id;
    const categoryId = row.data.category_id;
    return [brandId, categoryId].filter((id): id is number | string => typeof id === "number" || typeof id === "string");
  }).map(String))];

  const catalogById = new Map<string, Record<string, unknown>>();
  if (ids.length) {
    const { data: catalog, error: catalogError } = await supabase
      .from("catalog_items")
      .select("id, kind, data")
      .in("id", ids);
    if (catalogError) throw new Error(`Could not load product categories: ${catalogError.message}`);
    for (const item of catalog || []) {
      catalogById.set(String(item.id), { ...item.data, id: item.id, kind: item.kind });
    }
  }

  return productRows.map((row) => {
    const product = row.data;
    const brand = catalogById.get(String(product.brand_id));
    const category = catalogById.get(String(product.category_id));
    const rawName = product.name;
    const name = rawName && typeof rawName === "object"
      ? rawName as { en: string; [key: string]: string }
      : { en: row.slug };
    return {
      ...product,
      id: row.id,
      slug: row.slug,
      status: row.status,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      name,
      media: Array.isArray(product.media) ? product.media : [],
      variants: Array.isArray(product.variants) ? product.variants : [],
      brand: brand ? { ...brand, name: brand.name || { en: languageValue(brand.name) } } : undefined,
      category: category ? { ...category, name: category.name || { en: languageValue(category.name) } } : undefined,
    };
  });
}

export async function getSupabaseProduct(id: string | number) {
  const supabase = createSupabaseAdminClient();
  const { data: row, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load product: ${error.message}`);
  if (!row) return null;

  const [product] = await serializeProductRows(supabase, [row as ProductRow]);
  return product ?? null;
}

