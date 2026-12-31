"use client";

import React, { useState } from "react";
import Image from "next/image";
import { FiCheck, FiMinus, FiPlus } from "react-icons/fi";
import { Product, Variant } from "@/types/ProductType";
import { useStore } from "@/context/StoreContent";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";
import {
  findVariantBySize,
  formatProductTitle,
  getProductColorInfo,
  getProductImage,
  getProductPrices,
  getProductSizes,
  isVariantInStock,
} from "@/utils/productUtils";

export default function CartItemProduct({
  product,
  productIndex,
  selectTheProductForOrder,
}: {
  product: Product;
  productIndex: number;
  selectTheProductForOrder: (product: Product, productIndex: number) => void;
}) {
  const { cartItems, setCartItems } = useStore();
  const settings = useStorefrontSettings();
  const colorInfo = getProductColorInfo(
    product,
    productIndex,
    settings.brandName,
    settings.productSeries
  );
  const sizes = getProductSizes(product);

  const [selectedSize, setSelectedSize] = useState<string>(
    product.selectedSize || sizes[0] || "M"
  );
  const [imgSrc, setImgSrc] = useState(getProductImage(product, productIndex));

  const matchedVariant: Variant | undefined = findVariantBySize(
    product,
    selectedSize
  );
  const pricing = getProductPrices(product, matchedVariant);
  const inStock = isVariantInStock(matchedVariant);

  const handleSelectSize = (e: React.MouseEvent, size: string) => {
    e.stopPropagation();
    const targetVariant = findVariantBySize(product, size);
    if (!isVariantInStock(targetVariant)) return;

    setSelectedSize(size);
    const updated = cartItems.map((item, idx) => {
      if (idx === productIndex) {
        return {
          ...item,
          selectedSize: size,
          selectedVariant: targetVariant
            ? { ...targetVariant, variantId: targetVariant.id.toString() }
            : item.selectedVariant,
        };
      }
      return item;
    });
    setCartItems(updated);
  };

  const decreaseProductQuantity = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currentQuantity = product.quantity || 1;
    if (currentQuantity > 1) {
      const updated = cartItems.map((item, idx) => {
        if (idx === productIndex) {
          return { ...item, quantity: currentQuantity - 1 };
        }
        return item;
      });
      setCartItems(updated);
    }
  };

  const increaseProductQuantity = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currentQuantity = product.quantity || 1;
    const maxAllowed =
      matchedVariant?.purchasable !== "always" &&
      typeof matchedVariant?.total_stock_count === "number" &&
      matchedVariant.total_stock_count > 0
        ? Math.min(50, matchedVariant.total_stock_count)
        : 50;

    if (currentQuantity < maxAllowed) {
      const updated = cartItems.map((item, idx) => {
        if (idx === productIndex) {
          return { ...item, quantity: currentQuantity + 1 };
        }
        return item;
      });
      setCartItems(updated);
    }
  };

  const sendAddToCartEvent = () => {
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: "add_to_cart",
        ecommerce: {
          currency: "BDT",
          value: pricing.sellingPrice,
          items: [
            {
              item_id: product.id,
              item_name:
                colorInfo.productTitle || formatProductTitle(product?.name?.en),
              price: pricing.sellingPrice,
              quantity: product.quantity || 1,
              item_variant: selectedSize,
            },
          ],
        },
      });
    }
  };

  const isSelected = !product.selectForOrder;
  const quantity = product.quantity || 1;
  const subtotal = pricing.sellingPrice * quantity;
  const displayTitle =
    colorInfo.productTitle || formatProductTitle(product.name?.en);

  return (
    <div
      className={`overflow-hidden rounded-xl border transition-all cursor-pointer ${
        isSelected
          ? "border-obsidian-900 shadow-card ring-1 ring-obsidian-900 bg-white"
          : "border-ink/15 hover:border-ink/35 bg-white/85 opacity-85 hover:opacity-100"
      }`}
      onClick={() => {
        if (!inStock && !isSelected) return;
        sendAddToCartEvent();
        selectTheProductForOrder(product, productIndex);
      }}
    >
      <div className="p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4">
        {/* Selection Checkbox (5px radius) */}
        <div className="pt-2 shrink-0">
          <div
            className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center transition-colors ${
              isSelected
                ? "border-brand-500 bg-brand-500 text-white"
                : "border-frost-300 bg-white"
            }`}
          >
            {isSelected && <FiCheck className="w-3 h-3 stroke-[3]" />}
          </div>
        </div>

        {/* Jacket Thumbnail (5px radius) */}
        <div className="relative h-[88px] w-[72px] shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-obsidian-800 sm:h-24 sm:w-20">
          <Image
            src={imgSrc}
            alt={displayTitle}
            fill
            sizes="80px"
            className="object-cover"
            onError={() => {
              if (colorInfo.fallbackImage) {
                setImgSrc(colorInfo.fallbackImage);
              }
            }}
          />
        </div>

        {/* Details & Variant Controls */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 mb-2">
            <div>
              <h4 className="text-obsidian-900 text-sm sm:text-base font-display font-semibold leading-snug">
                {displayTitle}
              </h4>
              <p className="text-xs font-medium text-ink-500 font-body mt-0.5">
                {colorInfo.bnTitle}
              </p>
            </div>

            <div className="flex items-baseline gap-2 shrink-0">
              {pricing.regularPrice > pricing.sellingPrice && (
                <span className="text-ink-400 text-xs font-medium line-through font-latin sm:text-sm">
                  BDT {pricing.regularPrice.toLocaleString("en-US")}
                </span>
              )}
              <span className="text-obsidian-900 text-base sm:text-lg font-latin font-bold">
                BDT {pricing.sellingPrice.toLocaleString("en-US")}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 mt-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-body text-xs font-medium text-ink-500 sm:text-sm">
                Color:
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-frost-50 px-2.5 py-0.5 text-xs text-obsidian-900 font-medium">
                <span
                  className={`w-2.5 h-2.5 rounded-[2px] border ${colorInfo.dotClass}`}
                />
                <span>{colorInfo.bnName}</span>
              </span>
              {!inStock && (
                <span className="rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-medium font-body text-red-700">
                  Out of stock
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-body text-xs font-medium text-ink-500 sm:text-sm">
                Size:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {sizes.map((sz) => {
                  const isCurrent = selectedSize === sz;
                  const szVariant = findVariantBySize(product, sz);
                  const szInStock = isVariantInStock(szVariant);
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={!szInStock}
                      onClick={(e) => handleSelectSize(e, sz)}
                      className={`rounded-[5px] border px-2.5 py-1 text-xs font-latin font-semibold transition-colors min-w-[38px] text-center ${
                        !szInStock
                          ? "border-frost-200 bg-frost-100 text-ink-400 line-through cursor-not-allowed"
                          : isCurrent
                          ? "border-obsidian-900 bg-obsidian-900 text-white cursor-pointer"
                          : "border-ink/20 bg-white text-ink-700 hover:border-obsidian-900 hover:bg-frost-50 cursor-pointer"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap mt-3.5 pt-3 border-t border-ink/10">
            <div
              className="inline-flex items-center rounded-[5px] overflow-hidden border border-ink/20 bg-white"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={decreaseProductQuantity}
                className="w-8 h-8 flex items-center justify-center hover:bg-frost-100 text-obsidian-900 border-r border-ink/20 transition-colors cursor-pointer"
                aria-label="Decrease quantity"
              >
                <FiMinus className="w-3.5 h-3.5" />
              </button>
              <div className="w-9 h-8 flex items-center justify-center text-obsidian-900 font-latin font-semibold text-sm">
                {quantity}
              </div>
              <button
                type="button"
                onClick={increaseProductQuantity}
                className="w-8 h-8 flex items-center justify-center hover:bg-frost-100 text-obsidian-900 border-l border-ink/20 transition-colors cursor-pointer"
                aria-label="Increase quantity"
              >
                <FiPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-xs font-medium sm:text-sm font-body text-ink-600">
              Subtotal:{" "}
              <span className="font-latin font-bold text-base sm:text-lg text-obsidian-900">
                BDT {subtotal.toLocaleString("en-US")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
