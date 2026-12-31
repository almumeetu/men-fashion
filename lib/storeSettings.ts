import { API_BASE_URL, ORDER_CONFIG, SITE_CONFIG } from "@/config/general.config";

export interface StorefrontSettings {
  brandName: string;
  productSeries: string;
  logoSrc: string;
  helplinePhone: string;
  whatsappPhone: string;
  whatsappText: string;
  whatsappLink: string;
  orderTitle: string;
  orderSubtitle: string;
  orderButtonText: string;
  dhakaCityLabel: string;
  dhakaCityPrice: number;
  dhakaSuburbsLabel: string;
  dhakaSuburbsPrice: number;
  outsideDhakaLabel: string;
  outsideDhakaPrice: number;
  customerId: number;
  channelId: number;
  branchId: number;
  organizationId: number;
  uomId: number;
  uomCode: string;
}

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  brandName: SITE_CONFIG.brandName,
  productSeries: SITE_CONFIG.productSeries,
  logoSrc: SITE_CONFIG.logoSrc,
  helplinePhone: SITE_CONFIG.helplinePhone,
  whatsappPhone: SITE_CONFIG.whatsappPhone,
  whatsappText: SITE_CONFIG.whatsappText,
  whatsappLink: SITE_CONFIG.whatsappLink,
  orderTitle: process.env.NEXT_PUBLIC_ORDER_TITLE || "আপনার অর্ডার সম্পন্ন করুন",
  orderSubtitle: process.env.NEXT_PUBLIC_ORDER_SUBTITLE || "রং, সাইজ ও ডেলিভারির তথ্য দিন—পণ্য হাতে পেয়ে দেখে মূল্য পরিশোধ করুন।",
  orderButtonText: process.env.NEXT_PUBLIC_ORDER_BUTTON_TEXT || "অর্ডার কনফার্ম করুন",
  dhakaCityLabel: process.env.NEXT_PUBLIC_SHIPPING_DHAKA_CITY_LABEL || "ঢাকা শহর",
  dhakaCityPrice: Number(process.env.NEXT_PUBLIC_SHIPPING_DHAKA_CITY_PRICE || 70),
  dhakaSuburbsLabel: process.env.NEXT_PUBLIC_SHIPPING_DHAKA_SUBURBS_LABEL || "ঢাকার আশেপাশের এলাকা",
  dhakaSuburbsPrice: Number(process.env.NEXT_PUBLIC_SHIPPING_DHAKA_SUBURBS_PRICE || 100),
  outsideDhakaLabel: process.env.NEXT_PUBLIC_SHIPPING_OUTSIDE_DHAKA_LABEL || "ঢাকার বাইরে",
  outsideDhakaPrice: Number(process.env.NEXT_PUBLIC_SHIPPING_OUTSIDE_DHAKA_PRICE || 130),
  customerId: ORDER_CONFIG.customerId,
  channelId: ORDER_CONFIG.channelId,
  branchId: ORDER_CONFIG.branchId,
  organizationId: ORDER_CONFIG.organizationId,
  uomId: ORDER_CONFIG.uomId,
  uomCode: ORDER_CONFIG.uomCode,
};

const aliases: Record<keyof StorefrontSettings, string[]> = {
  brandName: ["brandName", "brand_name", "store_name", "storeName"],
  productSeries: ["productSeries", "product_series"],
  logoSrc: ["logoSrc", "logo_src", "logo_url"],
  helplinePhone: ["helplinePhone", "helpline_phone", "support_phone"],
  whatsappPhone: ["whatsappPhone", "whatsapp_phone"],
  whatsappText: ["whatsappText", "whatsapp_text"],
  whatsappLink: ["whatsappLink", "whatsapp_link"],
  orderTitle: ["orderTitle", "order_title"],
  orderSubtitle: ["orderSubtitle", "order_subtitle"],
  orderButtonText: ["orderButtonText", "order_button_text"],
  dhakaCityLabel: ["dhakaCityLabel", "shipping_dhaka_city_label", "shipping_dhaka_city_name"],
  dhakaCityPrice: ["dhakaCityPrice", "shipping_dhaka_city_price"],
  dhakaSuburbsLabel: ["dhakaSuburbsLabel", "shipping_dhaka_suburbs_label", "shipping_dhaka_suburbs_name"],
  dhakaSuburbsPrice: ["dhakaSuburbsPrice", "shipping_dhaka_suburbs_price"],
  outsideDhakaLabel: ["outsideDhakaLabel", "shipping_outside_dhaka_label", "shipping_outside_dhaka_name"],
  outsideDhakaPrice: ["outsideDhakaPrice", "shipping_outside_dhaka_price"],
  customerId: ["customerId", "customer_id"],
  channelId: ["channelId", "channel_id"],
  branchId: ["branchId", "branch_id"],
  organizationId: ["organizationId", "organization_id"],
  uomId: ["uomId", "uom_id"],
  uomCode: ["uomCode", "uom_code"],
};

function unwrapSettings(payload: any): Record<string, unknown> {
  let value = payload?.data ?? payload;
  if (value?.settings) value = value.settings;
  if (Array.isArray(value)) {
    return Object.fromEntries(
      value
        .map((entry: any) => [entry?.key ?? entry?.name ?? entry?.slug, entry?.value])
        .filter(([key]) => typeof key === "string" && key.length > 0),
    );
  }
  return value && typeof value === "object" ? value : {};
}

export function normalizeStorefrontSettings(payload: unknown): StorefrontSettings {
  const raw = unwrapSettings(payload);
  const result = { ...DEFAULT_STOREFRONT_SETTINGS };
  (Object.keys(aliases) as (keyof StorefrontSettings)[]).forEach((field) => {
    const key = aliases[field].find((candidate) => raw[candidate] !== undefined && raw[candidate] !== null);
    if (!key) return;
    const value = raw[key];
    if (typeof result[field] === "number") {
      const numberValue = Number(value);
      if (Number.isFinite(numberValue)) (result[field] as number) = numberValue;
    } else if (typeof value === "string") {
      (result[field] as string) = value;
    }
  });
  if (!raw.whatsappLink && !raw.whatsapp_link) {
    result.whatsappLink = `https://wa.me/${result.whatsappPhone.replace(/[^\d]/g, "")}`;
  }
  return result;
}

export async function fetchStorefrontSettings(): Promise<StorefrontSettings> {
  if (!API_BASE_URL) return DEFAULT_STOREFRONT_SETTINGS;

  try {
    const response = await fetch(`${API_BASE_URL}/settings`, { cache: "no-store" });
    if (!response.ok) return DEFAULT_STOREFRONT_SETTINGS;
    return normalizeStorefrontSettings(await response.json());
  } catch (error) {
    console.error("Failed to fetch storefront settings:", error);
    return DEFAULT_STOREFRONT_SETTINGS;
  }
}
