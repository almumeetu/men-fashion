"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { Product } from "@/types/ProductType";
import { getProductPrices } from "@/utils/productUtils";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";

interface StickyMobileBarProps {
  products?: Product[];
}

export default function StickyMobileBar({ products }: StickyMobileBarProps) {
  const settings = useStorefrontSettings();
  const [visible, setVisible] = useState(false);

  const whatsappLink = settings.whatsappLink;

  const pricing =
    products && products.length > 0
      ? getProductPrices(products[0])
      : { sellingPrice: 2890, regularPrice: 3890 };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 250) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-obsidian-900/95 backdrop-blur-md border-t border-white/15 py-2.5 px-4 shadow-2xl pb-safe">
      <div className="flex items-center justify-between gap-3 max-w-md mx-auto">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2">
            <span className="font-latin font-bold text-xl text-white leading-none">
              ৳{pricing.sellingPrice.toLocaleString("en-US")}
            </span>
            {pricing.regularPrice > pricing.sellingPrice && (
              <span className="font-latin text-xs text-frost-300/50 line-through">
                ৳{pricing.regularPrice.toLocaleString("en-US")}
              </span>
            )}
          </div>
          <span className="text-[10px] font-body text-frost-300/70 mt-0.5">
            ক্যাশ অন ডেলিভারি
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Helpline"
            className="w-10 h-10 rounded-[5px] bg-white/10 border border-white/20 text-[#4ADE80] flex items-center justify-center shrink-0 active:scale-95"
          >
            <FaWhatsapp className="w-5 h-5" />
          </a>

          <Link
            href="#order"
            className="h-10 px-5 rounded-[5px] bg-brand-500 hover:bg-brand-600 border border-brand-400/40 font-display font-semibold text-sm text-white flex items-center gap-2 active:scale-95"
          >
            <FiShoppingBag className="w-4 h-4 shrink-0" />
            <span>অর্ডার করুন</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
