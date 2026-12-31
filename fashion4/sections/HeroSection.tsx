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
import { isLegacyDemoProduct } from "@/utils/productUtils";
import {
  getProductColorInfo,
  getProductImage,
  getProductPrices,
  formatProductTitle,
} from "@/utils/productUtils";

interface HeroSectionProps {
  products?: Product[];
}

const defaultVariants = [
  {
    id: "10",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Classic`,
    bnName: "ক্লাসিক",
    shortBnName: "ক্লাসিক",
    dotClass: "bg-[#14171C] border-neutral-500",
    src: "/images/t-shirt/men-tshirt.webp",
    fallbackSrc: "/images/t-shirt/men-tshirt.webp",
  },
  {
    id: "11",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Premium`,
    bnName: "প্রিমিয়াম",
    shortBnName: "প্রিমিয়াম",
    dotClass: "bg-[#3F4A38] border-[#56634D]",
    src: "/images/t-shirt/ments-tshirt.webp",
    fallbackSrc: "/images/t-shirt/ments-tshirt.webp",
  },
  {
    id: "12",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Pair`,
    bnName: "পেয়ার",
    shortBnName: "পেয়ার",
    dotClass: "bg-[#1B2B44] border-[#334B6E]",
    src: "/images/t-shirt/pair-dress.webp",
    fallbackSrc: "/images/t-shirt/pair-dress.webp",
  },
];

const HeroSection = ({ products }: HeroSectionProps) => {
  const settings = useStorefrontSettings();
  const titlePart1 =
    process.env.NEXT_PUBLIC_HERO_TITLE_PART1 || "তীব্র শীতেও";
  const titlePart2 =
    process.env.NEXT_PUBLIC_HERO_TITLE_PART2 || "আপনার অপ্রতিরোধ্য স্টাইল";
  const description =
    process.env.NEXT_PUBLIC_HERO_DESCRIPTION ||
    "উইন্ডপ্রুফ ওয়াটার-রেপেলেন্ট শেল এবং 380 GSM থার্মাল ইনসুলেশনের নিখুঁত সমন্বয়ে তৈরি — প্রচণ্ড ঠান্ডায় উষ্ণতা ও প্রিমিয়াম লুকের অনন্য অভিজ্ঞতা।";
  const buttonText =
    process.env.NEXT_PUBLIC_HERO_BUTTON_TEXT || "অর্ডার করুন";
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

  const logoSrc = settings.logoSrc.endsWith("frostline-logo-light.svg")
    ? "/images/brand/frostline-logo-dark.svg"
    : settings.logoSrc;

  const variants =
    products && products.length > 0
      ? products.map((prod, idx) => {
          const colorInfo = getProductColorInfo(prod, idx);
          const imgSrc = getProductImage(prod, idx);
          return {
            id: prod.id.toString(),
            name: isLegacyDemoProduct(prod)
              ? `${settings.brandName} ${settings.productSeries} — ${colorInfo.name}`
              : colorInfo.productTitle || formatProductTitle(prod.name?.en),
            bnName: colorInfo.bnName,
            shortBnName: colorInfo.shortBnName,
            dotClass: colorInfo.dotClass,
            src: imgSrc,
            fallbackSrc: colorInfo.fallbackImage,
          };
        })
      : defaultVariants;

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
    <div className="relative overflow-hidden bg-[#f3f0e9] text-obsidian-900">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-obsidian-900/[0.08] bg-[#f7f4ee]/90 backdrop-blur-md">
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

          <nav className="hidden md:flex items-center gap-8 text-xs font-body uppercase tracking-[0.12em] text-ink-600">
            <Link href="#features" className="hover:text-obsidian-900 transition-colors">
              Features
            </Link>
            <Link href="#reviews" className="hover:text-obsidian-900 transition-colors">
              Reviews
            </Link>
            <Link href="#size-chart" className="hover:text-obsidian-900 transition-colors">
              Size Guide
            </Link>
          </nav>

          <Link
            href="#order"
            className="inline-flex items-center gap-2 rounded-full bg-[#a76b43] hover:bg-[#895535] px-4 sm:px-5 h-9 sm:h-10 text-xs sm:text-sm font-display font-semibold text-white transition-colors shrink-0"
          >
            <FiShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{buttonText}</span>
          </Link>
        </div>
      </header>

      {/* Soft editorial texture and warm light */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-light opacity-40" />
        <div className="absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-[#c3a687]/15 blur-[140px]" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center opacity-[0.035] select-none">
          <span className="font-latin font-bold text-[96px] sm:text-[160px] lg:text-[230px] leading-none tracking-[0.22em] uppercase text-obsidian-900 whitespace-nowrap translate-y-6">
            {watermarkText}
          </span>
        </div>
      </div>

      {/* Hero Split */}
      <section className="relative z-10 py-5 sm:py-8 lg:py-10">
        <div className="container-x">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Editorial product story */}
            <div className="order-2 text-center lg:order-1 lg:col-span-5 lg:text-left">
              <div className="max-w-xl mx-auto lg:mx-0">
                <div className="mb-4 flex items-center justify-center gap-2.5 lg:justify-start">
                  <span className="h-px w-7 bg-[#a76b43]" />
                  <span className="font-latin text-[10px] font-semibold uppercase tracking-[0.22em] text-[#94603d] sm:text-[11px]">
                    {settings.brandName} · Premium outerwear
                  </span>
                </div>

                <h1 className="mb-4 font-display text-[24px] font-semibold leading-[1.28] tracking-[-0.025em] text-obsidian-900 sm:text-[32px] lg:text-[38px]">
                  <span className="block text-[#a76b43]">{titlePart1}</span>
                  <span className="mt-0.5 block">{titlePart2}</span>
                </h1>

                <p className="mb-5 font-body text-[14px] leading-[1.75] text-ink-600 sm:text-[15px]">
                  {description}
                </p>

                {/* Three key product details */}
                <div className="mb-5 grid max-w-lg grid-cols-3 gap-2 mx-auto lg:mx-0">
                  {specs.map(({ Icon, value, label }, idx) => (
                    <div key={idx} className="rounded-xl border border-[#e4ded3] bg-white/75 px-2 py-3 text-center shadow-[0_4px_16px_rgba(20,23,28,0.035)] sm:px-3">
                      <Icon className="mx-auto mb-1.5 h-4 w-4 text-[#a76b43]" />
                      <p className="font-latin text-[11px] font-semibold text-obsidian-900 sm:text-xs">
                        {value}
                      </p>
                      <p className="font-body text-[10px] leading-snug text-ink-500 sm:text-[11px]">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live API Price Display */}
                <div className="mb-5 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <div className="flex items-baseline gap-3">
                    <span className="font-latin text-3xl font-bold tracking-tight text-obsidian-900 sm:text-4xl">
                      ৳{pricing.sellingPrice.toLocaleString("en-US")}
                    </span>
                    {pricing.regularPrice > pricing.sellingPrice && (
                      <span className="font-latin text-base text-ink-400 line-through sm:text-lg">
                        ৳{pricing.regularPrice.toLocaleString("en-US")}
                      </span>
                    )}
                  </div>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center rounded-full border border-[#c79b78]/50 bg-[#eadbcf] px-3 py-1.5 text-xs font-display font-semibold text-[#895535]">
                      {discountPct}% ছাড়
                    </span>
                  )}
                </div>

                {/* CTAs */}
                <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                  <Link href="#order" className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-[#a76b43] px-7 font-display text-sm font-semibold text-white shadow-[0_10px_24px_rgba(167,107,67,0.22)] transition hover:bg-[#895535] sm:px-8">
                    <FiShoppingBag className="w-4 h-4 shrink-0" />
                    <span>{buttonText}</span>
                    <FiArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link href="#size-chart" className="inline-flex h-12 items-center justify-center rounded-full border border-[#cfc8bc] bg-white/50 px-6 font-display text-sm font-semibold text-obsidian-900 transition hover:border-obsidian-900/30 hover:bg-white">
                    <span>সাইজ চার্ট দেখুন</span>
                  </Link>
                </div>

              </div>
            </div>

            {/* Right Column: Premium jacket showcase */}
            <div className="order-1 flex flex-col items-center lg:order-2 lg:col-span-7">
              <div
                className="group w-full max-w-sm select-none sm:max-w-[420px]"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-white bg-[#d8d5cf] shadow-[0_20px_50px_rgba(28,31,29,0.15)]">
                  <Image
                    key={selectedVariant?.id}
                    src={imgSrc || selectedVariant?.src}
                    alt={selectedVariant?.name || "Winter Jacket"}
                    fill
                    sizes="(max-width: 768px) 92vw, 580px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                    priority
                    onError={() => {
                      if (selectedVariant?.fallbackSrc) {
                        setImgSrc(selectedVariant.fallbackSrc);
                      }
                    }}
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian-950/75 via-obsidian-950/20 to-transparent" />

                  {/* Active Colorway Tag */}
                  <div className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-white/20 bg-obsidian-950/75 px-3.5 py-2 backdrop-blur-md sm:left-5 sm:top-5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full border ${selectedVariant?.dotClass}`}
                    />
                    <span className="font-body text-xs text-white font-medium">
                      {selectedVariant?.bnName}
                    </span>
                  </div>

                  {/* Price Tag from API */}
                  <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur-sm sm:right-5 sm:top-5">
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
                              ? "w-8 bg-[#d1a880]"
                              : "w-3 bg-white/40 hover:bg-white/75"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Colorway Selector */}
                {variants.length > 1 && (
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {variants.map((variant, vIdx) => {
                      const isSelected = currentIndex === vIdx;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleSelectVariant(vIdx)}
                          className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                            isSelected
                              ? "border-[#c9b49c] bg-white shadow-[0_7px_22px_rgba(28,31,29,0.08)]"
                              : "border-[#e4ded3] bg-white/55 hover:bg-white/90"
                          }`}
                        >
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#ddd8ce]">
                            <Image
                              src={variant.src}
                              alt={variant.name}
                              fill
                              sizes="36px"
                              className="object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = variant.fallbackSrc;
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full border ${variant.dotClass}`}
                              />
                              <span
                                className={`text-[11px] font-display truncate ${
                                  isSelected
                                    ? "font-semibold text-obsidian-900"
                                    : "font-medium text-ink-500"
                                }`}
                              >
                                {variant.shortBnName}
                              </span>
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
