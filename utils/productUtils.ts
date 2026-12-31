import { Product, Variant } from "@/types/ProductType";
import { parsePrice } from "./parsePrice";
import { SITE_CONFIG } from "@/config/general.config";

export interface ProductPricingInfo {
  sellingPrice: number;
  regularPrice: number;
}

export interface ProductColorInfo {
  id: string;
  name: string;
  bnName: string;
  shortBnName: string;
  productTitle: string;
  bnTitle: string;
  fallbackImage: string;
  dotClass: string;
}

const DEFAULT_FALLBACK_IMAGES = [
  "/images/jacket/jacket-black.jpg",
  "/images/jacket/jacket-olive.jpg",
  "/images/jacket/jacket-navy.jpg",
];

/**
 * Detects whether a fetched product still carries legacy demo names
 * from the original template backend (e.g. Ladies T-shirt / Western Suit).
 */
export const isLegacyDemoProduct = (product?: Product): boolean => {
  const name = (product?.name?.en || "").toLowerCase();
  if (!name) return true;
  return /ladies|t-shirt|western\s*suit|pant\s*set/i.test(name);
};

export const getProductPrices = (
  product: Product,
  variant?: Variant
): ProductPricingInfo => {
  const targetVariant = variant || product.variants?.[0];
  const up = targetVariant?.unit_prices?.[0];
  const cp = targetVariant?.current_pricing;

  const discountPrice = parsePrice(
    up?.discount_price ??
      targetVariant?.discount_price ??
      cp?.discount_price ??
      cp?.discountPrice ??
      product.discount_price ??
      0
  );

  const retail = parsePrice(
    up?.retail_price?.value ??
      cp?.retail_price ??
      cp?.retailPrice ??
      targetVariant?.retail_price ??
      targetVariant?.retailPrice ??
      product.retail_price ??
      0
  );

  const unit = parsePrice(
    up?.unit_price?.value ?? cp?.unit_price ?? cp?.unitPrice ?? 0
  );

  let sellingPrice = 0;
  let regularPrice = 0;

  if (discountPrice > 0) {
    sellingPrice = discountPrice;
    regularPrice = Math.max(retail, unit, discountPrice);
  } else if (retail > 0 && unit > 0) {
    sellingPrice = Math.min(retail, unit);
    regularPrice = Math.max(retail, unit);
  } else {
    sellingPrice = retail || unit || 2890;
    regularPrice = sellingPrice;
  }

  return {
    sellingPrice,
    regularPrice,
  };
};

export const getProductColorInfo = (
  product: Product,
  index: number = 0
): ProductColorInfo => {
  const rawName = product.name?.en || "";
  const lower = rawName.toLowerCase();
  const id = product.id;
  const fallbackImage =
    DEFAULT_FALLBACK_IMAGES[index % DEFAULT_FALLBACK_IMAGES.length];

  const brand = SITE_CONFIG.brandName;
  const series = SITE_CONFIG.productSeries;

  // Respect admin-configured product names and colors directly when non-legacy
  if (!isLegacyDemoProduct(product)) {
    let dotClass = "bg-[#14171C] border-neutral-500";
    if (lower.includes("olive") || lower.includes("green")) {
      dotClass = "bg-[#3F4A38] border-[#56634D]";
    } else if (lower.includes("navy") || lower.includes("blue")) {
      dotClass = "bg-[#1B2B44] border-[#334B6E]";
    } else if (lower.includes("grey") || lower.includes("gray") || lower.includes("slate")) {
      dotClass = "bg-slate-600 border-slate-500";
    } else if (lower.includes("brown") || lower.includes("camel") || lower.includes("tan")) {
      dotClass = "bg-amber-800 border-amber-700";
    } else if (lower.includes("maroon") || lower.includes("burgundy") || lower.includes("red")) {
      dotClass = "bg-red-800 border-red-700";
    }

    const colorFromVariant =
      product.variants?.[0]?.option_values?.find((ov) =>
        /color|colour/i.test(ov.option_name?.en || "")
      )?.name?.en;

    const cleanColor =
      colorFromVariant ||
      rawName.split(/[—\-|]/).pop()?.trim() ||
      rawName;

    return {
      id: product.slug || `prod-${id}`,
      name: cleanColor,
      bnName: cleanColor,
      shortBnName: cleanColor,
      productTitle: rawName,
      bnTitle: "380 GSM Thermal Insulated Winter Jacket",
      fallbackImage,
      dotClass,
    };
  }

  // Legacy demo IDs (10, 11, 12) mapped to English winter jacket colorways
  if (id === 10 || lower.includes("obsidian") || (index === 0 && !lower.includes("olive") && !lower.includes("navy"))) {
    return {
      id: "obsidian-black",
      name: "Obsidian Black",
      bnName: "Obsidian Black",
      shortBnName: "Black",
      productTitle: `${brand} ${series} — Obsidian Black`,
      bnTitle: "380 GSM Thermal Insulated Winter Parka",
      fallbackImage: DEFAULT_FALLBACK_IMAGES[0],
      dotClass: "bg-[#14171C] border-neutral-500",
    };
  }
  if (id === 11 || lower.includes("olive") || (index === 1 && !lower.includes("navy"))) {
    return {
      id: "alpine-olive",
      name: "Alpine Olive",
      bnName: "Alpine Olive",
      shortBnName: "Olive",
      productTitle: `${brand} ${series} — Alpine Olive`,
      bnTitle: "380 GSM Thermal Insulated Winter Parka",
      fallbackImage: DEFAULT_FALLBACK_IMAGES[1],
      dotClass: "bg-[#3F4A38] border-[#56634D]",
    };
  }
  if (id === 12 || lower.includes("navy") || index === 2) {
    return {
      id: "midnight-navy",
      name: "Midnight Navy",
      bnName: "Midnight Navy",
      shortBnName: "Navy",
      productTitle: `${brand} ${series} — Midnight Navy`,
      bnTitle: "380 GSM Thermal Insulated Winter Parka",
      fallbackImage: DEFAULT_FALLBACK_IMAGES[2],
      dotClass: "bg-[#1B2B44] border-[#334B6E]",
    };
  }

  return {
    id: `jacket-${id}`,
    name: "Obsidian Black",
    bnName: "Obsidian Black",
    shortBnName: "Black",
    productTitle: `${brand} ${series}`,
    bnTitle: "380 GSM Thermal Insulated Winter Parka",
    fallbackImage,
    dotClass: "bg-[#14171C] border-neutral-500",
  };
};

export const getProductImage = (
  product: Product,
  index: number = 0
): string => {
  const colorInfo = getProductColorInfo(product, index);
  const shouldUseApiMedia =
    SITE_CONFIG.useApiMedia || !isLegacyDemoProduct(product);

  if (shouldUseApiMedia) {
    const primaryMedia = product.media?.find(
      (m) => !m.collection_name || m.collection_name === "images"
    )?.original_url;
    const apiImg = primaryMedia || product.thumbnail;
    if (apiImg) return apiImg;
  }

  return colorInfo.fallbackImage;
};

export const getProductSizes = (product: Product): string[] => {
  const sizes: string[] = [];
  for (const variant of product.variants || []) {
    if (variant.is_active === false) continue;
    for (const ov of variant.option_values || []) {
      if (/size/i.test(ov.option_name?.en || "") && ov.name?.en) {
        if (!sizes.includes(ov.name.en)) {
          sizes.push(ov.name.en);
        }
      }
    }
  }
  return sizes.length > 0 ? sizes : ["M", "L", "XL", "XXL"];
};

export const findVariantBySize = (
  product: Product,
  size?: string
): Variant | undefined => {
  const activeVariants = (product.variants || []).filter(
    (v) => v.is_active !== false
  );
  if (!size) return activeVariants[0] || product.variants?.[0];

  const matched = activeVariants.find((variant) =>
    (variant.option_values || []).some(
      (ov) =>
        /size/i.test(ov.option_name?.en || "") &&
        ov.name?.en?.toLowerCase() === size.toLowerCase()
    )
  );
  return matched || activeVariants[0] || product.variants?.[0];
};

export const isVariantInStock = (variant?: Variant): boolean => {
  if (!variant) return true;
  if (variant.is_active === false) return false;
  if (variant.purchasable === "always") return true;
  if (typeof variant.total_stock_count === "number") {
    return variant.total_stock_count > 0;
  }
  return true;
};

export const formatProductTitle = (name?: string): string => {
  const defaultTitle = `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries}`;
  if (!name) return defaultTitle;
  if (/ladies\s+red/i.test(name)) {
    return `${defaultTitle} — Obsidian Black`;
  }
  if (/ladies\s+white/i.test(name)) {
    return `${defaultTitle} — Alpine Olive`;
  }
  if (/ladies\s+black/i.test(name)) {
    return `${defaultTitle} — Midnight Navy`;
  }
  return name
    .replace(/ladies\s+/gi, "")
    .replace(/women'?s?\s+/gi, "")
    .replace(/t-shirt,?\s*pant\s*set\s*(stylish\s*dress)?/gi, SITE_CONFIG.productSeries)
    .replace(/western\s*suit/gi, SITE_CONFIG.productSeries)
    .replace(/t-shirt/gi, SITE_CONFIG.productSeries)
    .replace(/ওয়েস্টার্ন স্যুট/gi, SITE_CONFIG.productSeries)
    .replace(/টি-শার্ট/gi, SITE_CONFIG.productSeries)
    .trim();
};
