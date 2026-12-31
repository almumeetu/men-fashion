import { Product } from "@/types/ProductType";

export const sampleProducts: Product[] = [
  {
    id: 10,
    name: {
      en: "Frostline Apex Parka — Obsidian Black",
    },
    slug: "frostline-apex-parka-obsidian-black",
    description: {
      en: "Premium men's windproof and water-repellent winter parka in Obsidian Black with 380 GSM thermal insulation and soft polar fleece lining.",
    },
    status: "published",
    is_active: true,
    thumbnail: "/images/jacket/jacket-black.jpg",
    media: [
      {
        order_column: 1,
        original_url: "/images/jacket/jacket-black.jpg",
        collection_name: "images",
      },
      {
        order_column: 2,
        original_url: "/images/jacket/jacket-size-guide.svg",
        collection_name: "size_chart",
      },
    ],
    variants: [
      {
        id: 52,
        sku: "FL-APX-BLK",
        unit_quantity: 1,
        total_stock_count: 140,
        purchasable: "always",
        is_active: true,
        current_pricing: {
          id: 73,
          unit_price: "BDT 3,890.00",
          retail_price: "BDT 2,890.00",
        },
        unit_prices: [
          {
            id: 52,
            uom_id: 1,
            unit_price: { value: 3890, currency_code: "BDT" },
            retail_price: { value: 2890, currency_code: "BDT" },
            is_base: true,
          },
        ],
        option_values: [],
      },
    ],
  },
  {
    id: 11,
    name: {
      en: "Frostline Apex Parka — Alpine Olive",
    },
    slug: "frostline-apex-parka-alpine-olive",
    description: {
      en: "Premium men's windproof and water-repellent winter parka in Alpine Olive with 380 GSM thermal insulation and soft polar fleece lining.",
    },
    status: "published",
    is_active: true,
    thumbnail: "/images/jacket/jacket-olive.jpg",
    media: [
      {
        order_column: 1,
        original_url: "/images/jacket/jacket-olive.jpg",
        collection_name: "images",
      },
      {
        order_column: 2,
        original_url: "/images/jacket/jacket-size-guide.svg",
        collection_name: "size_chart",
      },
    ],
    variants: [
      {
        id: 53,
        sku: "FL-APX-OLV",
        unit_quantity: 1,
        total_stock_count: 95,
        purchasable: "always",
        is_active: true,
        current_pricing: {
          id: 71,
          unit_price: "BDT 3,890.00",
          retail_price: "BDT 2,890.00",
        },
        unit_prices: [
          {
            id: 53,
            uom_id: 1,
            unit_price: { value: 3890, currency_code: "BDT" },
            retail_price: { value: 2890, currency_code: "BDT" },
            is_base: true,
          },
        ],
        option_values: [],
      },
    ],
  },
  {
    id: 12,
    name: {
      en: "Frostline Apex Parka — Midnight Navy",
    },
    slug: "frostline-apex-parka-midnight-navy",
    description: {
      en: "Premium men's windproof and water-repellent winter parka in Midnight Navy with 380 GSM thermal insulation and soft polar fleece lining.",
    },
    status: "published",
    is_active: true,
    thumbnail: "/images/jacket/jacket-navy.jpg",
    media: [
      {
        order_column: 1,
        original_url: "/images/jacket/jacket-navy.jpg",
        collection_name: "images",
      },
      {
        order_column: 2,
        original_url: "/images/jacket/jacket-size-guide.svg",
        collection_name: "size_chart",
      },
    ],
    variants: [
      {
        id: 54,
        sku: "FL-APX-NVY",
        unit_quantity: 1,
        total_stock_count: 110,
        purchasable: "always",
        is_active: true,
        current_pricing: {
          id: 70,
          unit_price: "BDT 3,890.00",
          retail_price: "BDT 2,890.00",
        },
        unit_prices: [
          {
            id: 54,
            uom_id: 1,
            unit_price: { value: 3890, currency_code: "BDT" },
            retail_price: { value: 2890, currency_code: "BDT" },
            is_base: true,
          },
        ],
        option_values: [],
      },
    ],
  },
];

export const sampleProduct: Product = sampleProducts[0];

export default sampleProduct;
