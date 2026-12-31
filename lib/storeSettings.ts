import { ORDER_CONFIG, SITE_CONFIG } from "@/config/general.config";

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
  orderTitle: process.env.NEXT_PUBLIC_ORDER_TITLE || "Complete Your Order",
  orderSubtitle: process.env.NEXT_PUBLIC_ORDER_SUBTITLE || "Choose your style, enter your delivery details, and pay only when your order arrives.",
  orderButtonText: process.env.NEXT_PUBLIC_ORDER_BUTTON_TEXT || "Place My Order",
  dhakaCityLabel: process.env.NEXT_PUBLIC_SHIPPING_DHAKA_CITY_LABEL || "Inside Dhaka",
  dhakaCityPrice: Number(process.env.NEXT_PUBLIC_SHIPPING_DHAKA_CITY_PRICE || 70),
  dhakaSuburbsLabel: process.env.NEXT_PUBLIC_SHIPPING_DHAKA_SUBURBS_LABEL || "Dhaka Suburbs",
  dhakaSuburbsPrice: Number(process.env.NEXT_PUBLIC_SHIPPING_DHAKA_SUBURBS_PRICE || 100),
  outsideDhakaLabel: process.env.NEXT_PUBLIC_SHIPPING_OUTSIDE_DHAKA_LABEL || "Outside Dhaka",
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
