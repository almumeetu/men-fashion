type JsonRecord = Record<string, unknown>;

const asNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

function normalizeVariant(variant: JsonRecord, index: number, productId: number) {
  const id = Number(variant.id) || productId * 1000 + index + 1;
  const rawPrices = Array.isArray(variant.unit_prices) ? variant.unit_prices : [];
  const unitPrices = rawPrices.map((raw: JsonRecord, priceIndex: number) => {
    const rawUnit = raw.unit_price as JsonRecord | number | string | undefined;
    const rawRetail = raw.retail_price as JsonRecord | number | string | undefined;
    const unitPrice = typeof rawUnit === "object" && rawUnit !== null ? rawUnit.value : rawUnit;
    const retailPrice = typeof rawRetail === "object" && rawRetail !== null ? rawRetail.value : rawRetail;
    return {
      ...raw,
      id: Number(raw.id) || id + priceIndex,
      uom_id: asNumber(raw.uom_id, 1),
      unit_price: { value: asNumber(unitPrice), currency_code: "BDT" },
      retail_price: { value: asNumber(retailPrice), currency_code: "BDT" },
      is_base: raw.is_base !== false,
    };
  });
  const firstPrice = unitPrices[0];
  const stock = asNumber(variant.total_stock_count);

  return {
    ...variant,
    id,
    sku: typeof variant.sku === "string" ? variant.sku : "",
    total_stock_count: stock,
    purchasable: variant.purchasable || (inputStockIncluded(variant) || stock > 0 ? "stock" : "always"),
    is_active: variant.is_active !== false,
    option_values: Array.isArray(variant.option_values) ? variant.option_values : [],
    unit_prices: unitPrices,
    current_pricing: firstPrice
      ? {
          id: firstPrice.id,
          unit_price: String(firstPrice.unit_price.value),
          retail_price: String(firstPrice.retail_price.value),
        }
      : variant.current_pricing || {},
  };
}

function inputStockIncluded(variant: JsonRecord) {
  return variant.include_stock === true;
}

export function normalizeProductData(
  payload: JsonRecord,
  productId: number,
  existing: JsonRecord = {},
) {
  const input = { ...existing, ...payload };
  const variants = Array.isArray(input.variants)
    ? input.variants.map((variant: JsonRecord, index: number) =>
        normalizeVariant(
          { ...variant, include_stock: input.include_stock },
          index,
          productId,
        ),
      )
    : [];
  const name = input.name && typeof input.name === "object"
    ? input.name
    : { en: String(input.name || "") };
  const description = input.description && typeof input.description === "object"
    ? input.description
    : { en: String(input.description || "") };
  const media = Array.isArray(input.media) ? input.media : [];

  return {
    ...input,
    id: productId,
    name,
    description,
    slug: String(input.slug || ""),
    status: String(input.status || "draft"),
    is_active: input.is_active !== false,
    media,
    thumbnail: String(input.thumbnail || media[0]?.original_url || ""),
    variants,
  };
}
