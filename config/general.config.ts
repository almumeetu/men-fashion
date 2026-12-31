export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "") || "";

export const SITE_CONFIG = {
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME || "FROSTLINE",
  productSeries: process.env.NEXT_PUBLIC_PRODUCT_SERIES || "Apex Parka",
  logoSrc:
    process.env.NEXT_PUBLIC_SITE_ICON ||
    "/images/brand/frostline-logo-light.svg",
  helplinePhone: process.env.NEXT_PUBLIC_HELPLINE_PHONE || "01700000000",
  whatsappText: process.env.NEXT_PUBLIC_WHATSAPP_TEXT || "Need Help?",
  whatsappPhone:
    process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "+8801700000000",
  get whatsappLink() {
    return (
      process.env.NEXT_PUBLIC_WHATSAPP_LINK ||
      `https://wa.me/${this.whatsappPhone.replace(/[^\d]/g, "")}`
    );
  },
  useApiMedia: process.env.NEXT_PUBLIC_USE_API_MEDIA === "true",
};

export const ORDER_CONFIG = {
  customerId: Number(process.env.NEXT_PUBLIC_CUSTOMER_ID || 1),
  channelId: Number(process.env.NEXT_PUBLIC_CHANNEL_ID || 2),
  branchId: Number(process.env.NEXT_PUBLIC_BRANCH_ID || 1),
  organizationId: Number(process.env.NEXT_PUBLIC_ORGANIZATION_ID || 1),
  uomId: Number(process.env.NEXT_PUBLIC_UOM_ID || 1),
  uomCode: process.env.NEXT_PUBLIC_UOM_CODE || "pcs",
};

export const getTenantConfig = (_subdomain?: string) => {
  return {
    api: {
      baseUrl: API_BASE_URL,
    },
  };
};
