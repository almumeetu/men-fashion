import { Product, ProductDetailsResponse } from "@/types/ProductType";
import sampleProduct, { sampleProducts } from "@/data/sampleProduct";
import { getSupabaseProduct, listSupabaseProducts } from "@/lib/supabase/products";

// Winter categories — only these appear on the landing page
const WINTER_CATEGORIES = ["jacket", "hoodie", "sweat shirt", "sweatshirt"];

const hasSupabaseConfiguration = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export interface CategoryGroup {
  category: string;
  products: Product[];
}

function isWinterProduct(product: Product): boolean {
  const categoryName = (product as any)?.category?.name?.en || "";
  return WINTER_CATEGORIES.includes(categoryName.toLowerCase().trim());
}

export async function fetchProductById(
  id?: string | number
): Promise<Product> {
  const targetId = id || process.env.NEXT_PUBLIC_PRODUCT_ID || "10";
  if (!hasSupabaseConfiguration()) {
    return sampleProducts.find((p) => p.id === Number(targetId)) || sampleProduct;
  }
  const product = await getSupabaseProduct(targetId);
  if (product?.id) return product as Product;
  throw new Error(`Product ${targetId} was not found in Supabase.`);
}

async function fetchAllActiveProducts(): Promise<Product[]> {
  return await listSupabaseProducts({ publicOnly: true }) as Product[];
}

/** Returns only Winter collection products (Jacket, Hoodie, Sweat Shirt). */
export async function fetchLandingProducts(): Promise<Product[]> {
  if (!hasSupabaseConfiguration()) return sampleProducts;
  const all = await fetchAllActiveProducts();
  return all.filter(isWinterProduct);
}

/** Returns products grouped by category, Winter categories only. */
export async function fetchProductsByCategory(): Promise<CategoryGroup[]> {
  if (!hasSupabaseConfiguration()) {
    return [{ category: "Winter Collection", products: sampleProducts }];
  }
  const winter = (await fetchAllActiveProducts()).filter(isWinterProduct);
  const groupMap = new Map<string, Product[]>();
  for (const product of winter) {
    const catName: string = (product as any)?.category?.name?.en || "Other";
    if (!groupMap.has(catName)) groupMap.set(catName, []);
    groupMap.get(catName)!.push(product);
  }

  return Array.from(groupMap.entries()).map(([category, products]) => ({
    category,
    products,
  }));
}

export async function fetchProducts(): Promise<ProductDetailsResponse[]> {
  const products = await fetchLandingProducts();
  return products.map((p) => ({
    status: "success",
    message: "Product fetched successfully",
    data: p,
  }));
}
