"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiShield,
  FiShoppingBag,
  FiThermometer,
  FiWind,
} from "react-icons/fi";
import { Product } from "@/types/ProductType";
import { SITE_CONFIG } from "@/config/general.config";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";
import {
  getProductColorInfo,
  getProductPrices,
} from "@/utils/productUtils";

interface HeroSectionProps {
  products?: Product[];
}

const defaultVariants = [
  {
    id: "10",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Obsidian Black`,
    bnName: "অবসিডিয়ান ব্ল্যাক",
    shortBnName: "Black",
    dotClass: "bg-[#14171C] border-neutral-500",
    src: "/images/jacket/jacket-black.jpg",
    fallbackSrc: "/images/jacket/jacket-black.jpg",
  },
  {
    id: "11",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Alpine Olive`,
    bnName: "আলপাইন অলিভ",
    shortBnName: "Olive",
    dotClass: "bg-[#3F4A38] border-[#56634D]",
    src: "/images/jacket/jacket-olive.jpg",
    fallbackSrc: "/images/jacket/jacket-black.jpg",
  },
  {
    id: "12",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Midnight Navy`,
    bnName: "মিডনাইট নেভি",
    shortBnName: "Navy",
    dotClass: "bg-[#1B2B44] border-[#334B6E]",
    src: "/images/jacket/jacket-navy.jpg",
    fallbackSrc: "/images/jacket/jacket-black.jpg",
  },
];

const detailVariant = {
  id: "hero-details",
  name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Product Details`,
  bnName: "Details",
  shortBnName: "Details",
  dotClass: "bg-slate-400 border-slate-300",
  src: "/images/jacket/jacket-detail.jpg",
  fallbackSrc: "/images/jacket/jacket-black.jpg",
};

const HeroSection = ({ products }: HeroSectionProps) => {
  const settings = useStorefrontSettings();
  const titlePart1 =
    process.env.NEXT_PUBLIC_HERO_TITLE_PART1 || "Built for Deep Winter.";
  const titlePart2 =
    process.env.NEXT_PUBLIC_HERO_TITLE_PART2 || "Tailored for Modern Style.";
  const description =
    process.env.NEXT_PUBLIC_HERO_DESCRIPTION ||
    "Engineered with a windproof, water-repellent matte shell and 380 GSM thermal insulation for dependable warmth, breathability, and sharp everyday presence.";
  const buttonText =
    process.env.NEXT_PUBLIC_HERO_BUTTON_TEXT || "Order Now";
  const watermarkText =
    process.env.NEXT_PUBLIC_HERO_WATERMARK || settings.brandName;
  const specs = [
    {
      Icon: FiThermometer,
      value: process.env.NEXT_PUBLIC_HERO_SPEC_1_VALUE || "380 GSM",
      label: process.env.NEXT_PUBLIC_HERO_SPEC_1_LABEL || "থার্মাল ফিলিং",
    },
    {
      Icon: FiWind,
      value: process.env.NEXT_PUBLIC_HERO_SPEC_2_VALUE || "WINDPROOF",
      label: process.env.NEXT_PUBLIC_HERO_SPEC_2_LABEL || "স্টর্ম প্রটেকশন",
    },
    {
      Icon: FiShield,
      value: process.env.NEXT_PUBLIC_HERO_SPEC_3_VALUE || "DWR SHELL",
      label: process.env.NEXT_PUBLIC_HERO_SPEC_3_LABEL || "ওয়াটার রেপেলেন্ট",
    },
  ];

  const logoSrc = settings.logoSrc.endsWith("frostline-logo-dark.svg")
    ? "/images/brand/frostline-logo-light.svg"
    : settings.logoSrc;

  const variants = [
    ...(products && products.length > 0
      ? products.map((prod, idx) => {
          const colorInfo = getProductColorInfo(
            prod,
            idx,
            settings.brandName,
            settings.productSeries
          );
          const colorName = `${colorInfo.name} ${prod.name?.en || ""}`.toLowerCase();
          const imgSrc = /olive|green/.test(colorName)
            ? "/images/jacket/jacket-olive.jpg"
            : /navy|blue/.test(colorName)
            ? "/images/jacket/jacket-navy.jpg"
            : /black|obsidian/.test(colorName)
            ? "/images/jacket/jacket-black.jpg"
            : defaultVariants[idx % defaultVariants.length].src;
          return {
            id: prod.id.toString(),
            name:
              colorInfo.productTitle ||
              `${settings.brandName} ${settings.productSeries} — ${colorInfo.name}`,
            bnName: colorInfo.bnName,
            shortBnName: colorInfo.shortBnName,
            dotClass: colorInfo.dotClass,
            src: imgSrc,
            fallbackSrc: "/images/jacket/jacket-black.jpg",
          };
        })
      : defaultVariants),
    detailVariant,
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [imgSrc, setImgSrc] = useState(variants[0]?.src);
  const touchStartXRef = useRef<number | null>(null);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % variants.length);
  }, [variants.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + variants.length) % variants.length);
  }, [variants.length]);

  useEffect(() => {
    if (isPaused || variants.length <= 1) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 3500);
    return () => clearInterval(interval);
  }, [isPaused, variants.length, nextSlide]);

  const selectedVariant = variants[currentIndex] || variants[0];

  useEffect(() => {
    if (selectedVariant?.src) {
      setImgSrc(selectedVariant.src);
    }
  }, [selectedVariant]);

  const activeProduct =
    products?.find((p) => p.id.toString() === selectedVariant?.id) ||
    products?.[currentIndex] ||
    products?.[0];

  const pricing = activeProduct
    ? getProductPrices(activeProduct)
    : { sellingPrice: 2890, regularPrice: 3890 };

  const discountPct =
    pricing.regularPrice > pricing.sellingPrice
      ? Math.round(
          ((pricing.regularPrice - pricing.sellingPrice) /
            pricing.regularPrice) *
            100
        )
      : 0;

  const handleSelectVariant = (index: number) => {
    setCurrentIndex(index);
    setImgSrc(variants[index].src);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
    touchStartXRef.current = null;
  };

  return (
    <div className="relative overflow-hidden bg-[#090c10] text-white">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#090c10]/95 backdrop-blur-md">
        <div className="container-x h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src={logoSrc}
              alt={`${settings.brandName} Outerwear`}
              width={204}
              height={40}
              unoptimized
              priority
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-body uppercase tracking-[0.12em] text-frost-300">
            <Link href="#features" className="hover:text-white transition-colors">
              Features
            </Link>
            <Link href="#reviews" className="hover:text-white transition-colors">
              Reviews
            </Link>
            <Link href="#size-chart" className="hover:text-white transition-colors">
              Size Guide
            </Link>
          </nav>

          <Link
            href="#order"
            className="inline-flex items-center gap-2 rounded-[5px] bg-brand-500 hover:bg-brand-600 px-4 sm:px-5 h-9 sm:h-10 text-xs sm:text-sm font-display font-semibold text-white transition-colors shrink-0"
          >
            <FiShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{buttonText}</span>
          </Link>
        </div>
      </header>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-dark opacity-60" />
        <div className="absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-brand-500/10 blur-[140px]" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center opacity-[0.035] select-none">
          <span className="font-latin font-bold text-[96px] sm:text-[160px] lg:text-[230px] leading-none tracking-[0.22em] uppercase text-white whitespace-nowrap translate-y-6">
            {watermarkText}
          </span>
        </div>
      </div>

      {/* Hero Split */}
      <section className="relative z-10 py-8 sm:py-12 lg:py-16">
        <div className="container-x">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Editorial product story */}
            <div className="order-2 text-center lg:order-1 lg:col-span-6 lg:text-left">
              <div className="max-w-xl mx-auto lg:mx-0">
                <h1 className="mb-5 font-display text-[30px] font-semibold leading-[1.2] tracking-[-0.025em] text-white sm:text-[38px] lg:text-[46px]">
                  <span className="block text-brand-300">{titlePart1}</span>
                  <span className="mt-0.5 block">{titlePart2}</span>
                </h1>

                <p className="mb-7 max-w-[560px] font-body text-[15px] leading-[1.75] text-frost-300 sm:text-base">
                  {description}
                </p>

                {/* Three key product details */}
                <div className="mb-7 grid max-w-lg grid-cols-3 gap-0 overflow-hidden rounded-[5px] border border-white/15 bg-white/[0.035] mx-auto lg:mx-0">
                  {specs.map(({ Icon, value, label }, idx) => (
                    <div key={idx} className={`px-2 py-3 text-center sm:px-3 ${idx > 0 ? "border-l border-white/10" : ""}`}>
                      <Icon className="mx-auto mb-1.5 h-4 w-4 text-brand-300" />
                      <p className="font-latin text-[11px] font-semibold text-white sm:text-xs">
                        {value}
                      </p>
                      <p className="font-body text-[10px] leading-snug text-frost-300/70 sm:text-[11px]">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live API Price Display */}
                <div className="mb-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <div className="flex items-baseline gap-3">
                    <span className="font-latin text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      ৳{pricing.sellingPrice.toLocaleString("en-US")}
                    </span>
                    {pricing.regularPrice > pricing.sellingPrice && (
                      <span className="font-latin text-base text-frost-300/60 line-through sm:text-lg">
                        ৳{pricing.regularPrice.toLocaleString("en-US")}
                      </span>
                    )}
                  </div>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center rounded-[5px] border border-brand-400/30 bg-brand-400/10 px-3 py-1.5 text-xs font-display font-semibold text-brand-300">
                      {discountPct}% ছাড়
                    </span>
                  )}
                </div>

                {/* CTAs */}
                <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                  <Link href="#order" className="inline-flex h-12 items-center justify-center gap-2.5 rounded-[5px] bg-brand-500 px-7 font-display text-sm font-semibold text-white shadow-[0_10px_24px_rgba(200,94,27,0.22)] transition hover:bg-brand-600 sm:px-8">
                    <FiShoppingBag className="w-4 h-4 shrink-0" />
                    <span>{buttonText}</span>
                    <FiArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link href="#size-chart" className="inline-flex h-12 items-center justify-center rounded-[5px] border border-white/20 bg-white/[0.025] px-6 font-display text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/[0.06]">
                    <span>সাইজ চার্ট দেখুন</span>
                  </Link>
                </div>

              </div>
            </div>

            {/* Right Column: Premium jacket showcase */}
            <div className="order-1 flex flex-col items-center lg:order-2 lg:col-span-6">
              <div
                className="group w-full max-w-sm select-none sm:max-w-[500px] lg:max-w-[470px]"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[5px] border border-white/15 bg-[#171b1f] shadow-[0_24px_60px_rgba(0,0,0,0.38)]">
                  <Image
                    key={selectedVariant?.id}
                    src={imgSrc || selectedVariant?.src}
                    alt={selectedVariant?.name || "Winter Jacket"}
                    fill
                    sizes="(max-width: 768px) 92vw, 500px"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    priority
                    onError={() => {
                      if (selectedVariant?.fallbackSrc) {
                        setImgSrc(selectedVariant.fallbackSrc);
                      }
                    }}
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian-950/75 via-obsidian-950/20 to-transparent" />

                  {/* Active Colorway Tag */}
                  <div className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-[5px] border border-white/15 bg-[#090c10]/85 px-3 py-1.5 backdrop-blur-md sm:left-5 sm:top-5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full border ${selectedVariant?.dotClass}`} />
                    <span className="font-latin text-[11px] font-semibold text-white tracking-wide">
                      {selectedVariant?.shortBnName}
                    </span>
                  </div>

                  {/* Price Tag from API */}
                  <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-[5px] bg-white px-3 py-1.5 shadow-lg backdrop-blur-sm sm:right-5 sm:top-5">
                    {pricing.regularPrice > pricing.sellingPrice && (
                      <span className="text-xs text-ink-400 line-through font-latin">
                        ৳{pricing.regularPrice.toLocaleString("en-US")}
                      </span>
                    )}
                    <span className="text-sm font-bold text-obsidian-900 font-latin">
                      ৳{pricing.sellingPrice.toLocaleString("en-US")}
                    </span>
                  </div>

                  {/* Prev / Next Controls */}
                  {variants.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          prevSlide();
                        }}
                        aria-label="Previous slide"
                        className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-obsidian-950/75 text-white opacity-90 transition-all hover:bg-obsidian-950 sm:left-5 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <FiChevronLeft className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nextSlide();
                        }}
                        aria-label="Next slide"
                        className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-obsidian-950/75 text-white opacity-90 transition-all hover:bg-obsidian-950 sm:right-5 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <FiChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}

                  {/* Slide Indicators */}
                  {variants.length > 1 && (
                    <div className="absolute bottom-3.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
                      {variants.map((_, dotIdx) => (
                        <button
                          key={dotIdx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectVariant(dotIdx);
                          }}
                          aria-label={`Go to slide ${dotIdx + 1}`}
                          className={`h-1 rounded-[2px] transition-all duration-300 cursor-pointer ${
                            currentIndex === dotIdx
                              ? "w-8 bg-brand-400"
                              : "w-3 bg-white/40 hover:bg-white/75"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Colorway Selector */}
                {variants.length > 1 && (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {variants.map((variant, vIdx) => {
                      const isSelected = currentIndex === vIdx;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`Show ${variant.shortBnName} image`}
                          onClick={() => handleSelectVariant(vIdx)}
                          className={`flex min-h-[56px] min-w-0 items-center gap-2 rounded-[5px] border px-2 py-1.5 text-left transition-all duration-200 ${
                            isSelected
                              ? "border-brand-400/70 bg-white/[0.07]"
                              : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]"
                          }`}
                        >
                          <div className="relative h-10 w-8 shrink-0 overflow-hidden rounded-[3px] bg-[#171b1f]">
                            <Image
                              src={variant.src}
                              alt={variant.name}
                              fill
                              sizes="32px"
                              className="object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = variant.fallbackSrc;
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="mb-1 flex min-w-0 items-center gap-1.5">
                              <span className={`h-2 w-2 shrink-0 rounded-full border ${variant.dotClass}`} />
                              <span
                                className={`truncate font-display text-[10px] leading-tight sm:text-[11px] ${
                                  isSelected
                                    ? "font-semibold text-white"
                                    : "font-medium text-frost-300"
                                }`}
                              >
                                {variant.shortBnName}
                              </span>
                            </span>
                            <span className={`block text-[8px] font-latin font-semibold uppercase tracking-[0.1em] ${isSelected ? "text-brand-300" : "text-frost-300/50"}`}>
                              {isSelected ? "Active" : "Select"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HeroSection;
