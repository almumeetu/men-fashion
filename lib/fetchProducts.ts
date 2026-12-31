import { Product, ProductDetailsResponse } from "@/types/ProductType";
import { API_BASE_URL } from "@/config/general.config";
import sampleProduct, { sampleProducts } from "@/data/sampleProduct";

const REVALIDATE_SECONDS = Number(
  process.env.NEXT_PUBLIC_REVALIDATE_SECONDS || 60
);

// Winter categories — only these appear on the landing page
const WINTER_CATEGORIES = ["jacket", "hoodie", "sweat shirt", "sweatshirt"];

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
  const baseUrl = API_BASE_URL;

  if (!baseUrl) {
    return sampleProducts.find((p) => p.id === Number(targetId)) || sampleProduct;
  }

  try {
    const res = await fetch(`${baseUrl}/products/${targetId}/`, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (res.ok) {
      const json = await res.json();
      const product = json.data || json;

      if (product?.id) {
        return product as Product;
      }
    }

    const fallback =
      sampleProducts.find((p) => p.id === Number(targetId)) || sampleProduct;
    return fallback;
  } catch (error) {
    console.error(`Failed to fetch product ${targetId}:`, error);
    const fallback =
      sampleProducts.find((p) => p.id === Number(targetId)) || sampleProduct;
    return fallback;
  }
}

async function fetchAllActiveProducts(): Promise<Product[]> {
  const baseUrl = API_BASE_URL;
  if (!baseUrl) return [];

  const response = await fetch(`${baseUrl}/products?per_page=100&page=1`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) throw new Error(`Product request failed (${response.status})`);

  const json = await response.json();
  const responseData = json?.data;
  const firstPage: Product[] = Array.isArray(responseData)
    ? responseData
    : Array.isArray(responseData?.data)
      ? responseData.data
      : [];
  const pagination = Array.isArray(responseData) ? json?.meta : responseData;
  const lastPage = Math.min(Number(pagination?.last_page || 1), 20);

  const remainingPages = lastPage > 1
    ? await Promise.all(Array.from({ length: lastPage - 1 }, async (_, index) => {
        const pageResponse = await fetch(`${baseUrl}/products?per_page=100&page=${index + 2}`, {
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
        });
        if (!pageResponse.ok) return [];
        const pageJson = await pageResponse.json();
        const pageData = pageJson?.data;
        return Array.isArray(pageData) ? pageData : Array.isArray(pageData?.data) ? pageData.data : [];
      }))
    : [];

  const catalog = [...firstPage, ...remainingPages.flat()];
  return catalog.filter((product) => {
    if (product.is_active === false) return false;
    const status = product.status?.toLowerCase();
    return !status || ["published", "active", "enabled"].includes(status);
  });
}

/** Returns only Winter collection products (Jacket, Hoodie, Sweat Shirt). */
export async function fetchLandingProducts(): Promise<Product[]> {
  try {
    const all = await fetchAllActiveProducts();
    const winter = all.filter(isWinterProduct);
    // Fall back to sampleProducts (which are jackets) only if API returns nothing at all
    if (winter.length === 0 && all.length === 0) return sampleProducts;
    return winter;
  } catch (error) {
    console.error("Failed to fetch landing products:", error);
    return sampleProducts;
  }
}

/** Returns products grouped by category, Winter categories only. */
export async function fetchProductsByCategory(): Promise<CategoryGroup[]> {
  try {
    const all = await fetchAllActiveProducts();
    const winter = all.filter(isWinterProduct);

    // If nothing from API, return sample data as a single group
    if (winter.length === 0 && all.length === 0) {
      return [{ category: "Winter Collection", products: sampleProducts }];
    }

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
  } catch (error) {
    console.error("Failed to fetch products by category:", error);
    return [{ category: "Winter Collection", products: sampleProducts }];
  }
}

export async function fetchProducts(): Promise<ProductDetailsResponse[]> {
  const products = await fetchLandingProducts();
  return products.map((p) => ({
    status: "success",
    message: "Product fetched successfully",
    data: p,
  }));
}
