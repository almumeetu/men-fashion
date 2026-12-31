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
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Obsidian Black`,
    bnName: "অবসিডিয়ান ব্ল্যাক",
    shortBnName: "ব্ল্যাক",
    dotClass: "bg-[#14171C] border-neutral-500",
    src: "/images/jacket/jacket-black.jpg",
    fallbackSrc: "/images/jacket/jacket-black.jpg",
  },
  {
    id: "11",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Alpine Olive`,
    bnName: "অ্যালপাইন অলিভ",
    shortBnName: "অলিভ",
    dotClass: "bg-[#3F4A38] border-[#56634D]",
    src: "/images/jacket/jacket-olive.jpg",
    fallbackSrc: "/images/jacket/jacket-olive.jpg",
  },
  {
    id: "12",
    name: `${SITE_CONFIG.brandName} ${SITE_CONFIG.productSeries} — Midnight Navy`,
    bnName: "মিডনাইট নেভি",
    shortBnName: "নেভি",
    dotClass: "bg-[#1B2B44] border-[#334B6E]",
    src: "/images/jacket/jacket-navy.jpg",
    fallbackSrc: "/images/jacket/jacket-navy.jpg",
  },
];

const HeroSection = ({ products }: HeroSectionProps) => {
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
    process.env.NEXT_PUBLIC_HERO_WATERMARK || SITE_CONFIG.brandName;
  const trustNote =
    process.env.NEXT_PUBLIC_HERO_TRUST_NOTE ||
    "কোনো অগ্রিম পেমেন্ট নয় · পণ্য হাতে পেয়ে চেক করে মূল্য পরিশোধ করুন";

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

  const logoSrc = SITE_CONFIG.logoSrc;

  const variants =
    products && products.length > 0
      ? products.map((prod, idx) => {
          const colorInfo = getProductColorInfo(prod, idx);
          const imgSrc = getProductImage(prod, idx);
          return {
            id: prod.id.toString(),
            name: colorInfo.productTitle || formatProductTitle(prod.name?.en),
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
    <div className="relative overflow-hidden bg-obsidian-900 text-white">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-obsidian-900/90 backdrop-blur-md">
        <div className="container-x h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src={logoSrc}
              alt={`${SITE_CONFIG.brandName} Outerwear`}
              width={204}
              height={40}
              unoptimized
              priority
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-body uppercase tracking-[0.12em] text-frost-300">
            <Link href="#features" className="hover:text-white transition-colors">
              ফিচারসমূহ
            </Link>
            <Link href="#reviews" className="hover:text-white transition-colors">
              রিভিউ
            </Link>
            <Link href="#size-chart" className="hover:text-white transition-colors">
              সাইজ চার্ট
            </Link>
          </nav>

          <Link
            href="#order"
            className="inline-flex items-center gap-2 rounded-[5px] bg-brand-500 hover:bg-brand-600 border border-brand-400/40 px-4 sm:px-5 h-9 sm:h-10 text-xs sm:text-sm font-display font-semibold text-white transition-colors shrink-0"
          >
            <FiShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{buttonText}</span>
          </Link>
        </div>
      </header>

      {/* Atmospheric Grid & Subtle Warm Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-dark opacity-70" />
        <div className="absolute -top-24 -right-24 w-[500px] h-[500px] bg-brand-500/[0.11] blur-[130px]" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center opacity-[0.03] select-none">
          <span className="font-latin font-bold text-[96px] sm:text-[160px] lg:text-[230px] leading-none tracking-[0.22em] uppercase text-white whitespace-nowrap translate-y-6">
            {watermarkText}
          </span>
        </div>
      </div>

      {/* Hero Split */}
      <section className="relative z-10 py-10 sm:py-16 lg:py-20">
        <div className="container-x">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Column: Clean Headline & Specs */}
            <div className="lg:col-span-6 order-2 lg:order-1 text-center lg:text-left">
              <div className="max-w-xl mx-auto lg:mx-0">
                <h1 className="heading-hero mb-5">
                  <span className="block text-gradient">{titlePart1}</span>
                  <span className="block mt-1 text-white">{titlePart2}</span>
                </h1>

                <p className="font-body text-[15px] sm:text-lg text-frost-300/90 leading-[1.82] mb-8">
                  {description}
                </p>

                {/* 3-Column Spec Bar (5px radius) */}
                <div className="grid grid-cols-3 rounded-[5px] overflow-hidden border border-white/15 bg-white/[0.03] divide-x divide-white/15 mb-8 max-w-md mx-auto lg:mx-0">
                  {specs.map(({ Icon, value, label }, idx) => (
                    <div key={idx} className="px-3 py-3 text-center">
                      <Icon className="w-4 h-4 text-brand-300 mx-auto mb-1" />
                      <p className="font-latin text-xs sm:text-sm font-semibold text-white">
                        {value}
                      </p>
                      <p className="font-body text-[11px] text-frost-300/75">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live API Price Display */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 mb-7">
                  <div className="flex items-baseline gap-3">
                    <span className="font-latin text-3xl sm:text-4xl font-bold text-white tracking-tight">
                      ৳{pricing.sellingPrice.toLocaleString("en-US")}
                    </span>
                    {pricing.regularPrice > pricing.sellingPrice && (
                      <span className="font-latin text-base sm:text-lg text-frost-300/50 line-through">
                        ৳{pricing.regularPrice.toLocaleString("en-US")}
                      </span>
                    )}
                  </div>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center rounded-[5px] bg-brand-500/15 border border-brand-400/50 px-2.5 py-1 text-xs font-display font-semibold text-brand-300">
                      {discountPct}% ছাড়
                    </span>
                  )}
                </div>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5">
                  <Link href="#order" className="btn btn-primary px-9">
                    <FiShoppingBag className="w-4 h-4 shrink-0" />
                    <span>{buttonText}</span>
                    <FiArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link href="#size-chart" className="btn btn-ghost-dark px-7">
                    <span>সাইজ চার্ট দেখুন</span>
                  </Link>
                </div>

                <p className="mt-5 text-xs sm:text-sm text-frost-300/70 font-body">
                  ✓ {trustNote}
                </p>
              </div>
            </div>

            {/* Right Column: Jacket Showcase Slider (5px radius) */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center">
              <div
                className="w-full max-w-md sm:max-w-[500px] group select-none"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div className="relative aspect-square w-full rounded-[5px] overflow-hidden bg-obsidian-800 border border-white/15 shadow-lift">
                  <Image
                    key={selectedVariant?.id}
                    src={imgSrc || selectedVariant?.src}
                    alt={selectedVariant?.name || "Winter Jacket"}
                    fill
                    sizes="(max-width: 768px) 92vw, 500px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    priority
                    onError={() => {
                      if (selectedVariant?.fallbackSrc) {
                        setImgSrc(selectedVariant.fallbackSrc);
                      }
                    }}
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-obsidian-950/75 via-obsidian-950/20 to-transparent" />

                  {/* Active Colorway Tag */}
                  <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 rounded-[5px] bg-obsidian-950/85 border border-white/20 px-3 py-1.5 backdrop-blur-md">
                    <span
                      className={`w-2.5 h-2.5 rounded-[2px] border ${selectedVariant?.dotClass}`}
                    />
                    <span className="font-body text-xs text-white font-medium">
                      {selectedVariant?.bnName}
                    </span>
                  </div>

                  {/* Price Tag from API */}
                  <div className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-2 rounded-[5px] bg-white px-3 py-1.5 shadow-md">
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
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[5px] bg-obsidian-950/80 hover:bg-obsidian-950 border border-white/25 text-white flex items-center justify-center transition-all opacity-90 sm:opacity-0 group-hover:opacity-100 cursor-pointer z-10"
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[5px] bg-obsidian-950/80 hover:bg-obsidian-950 border border-white/25 text-white flex items-center justify-center transition-all opacity-90 sm:opacity-0 group-hover:opacity-100 cursor-pointer z-10"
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

                {/* Colorway Selector Strip (5px radius) */}
                {variants.length > 1 && (
                  <div className="mt-3 grid grid-cols-3 rounded-[5px] overflow-hidden border border-white/15 divide-x divide-white/15 bg-obsidian-950/50">
                    {variants.map((variant, vIdx) => {
                      const isSelected = currentIndex === vIdx;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleSelectVariant(vIdx)}
                          className={`flex items-center gap-2.5 p-2.5 transition-all cursor-pointer text-left ${
                            isSelected
                              ? "bg-white/[0.12] border-t-2 border-t-brand-400"
                              : "hover:bg-white/[0.05] border-t-2 border-t-transparent"
                          }`}
                        >
                          <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-[5px] overflow-hidden bg-obsidian-800 shrink-0 border border-white/10">
                            <Image
                              src={variant.src}
                              alt={variant.name}
                              fill
                              sizes="44px"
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
                                className={`w-2 h-2 rounded-[2px] border shrink-0 ${variant.dotClass}`}
                              />
                              <span
                                className={`text-xs font-display truncate ${
                                  isSelected
                                    ? "text-white font-semibold"
                                    : "text-frost-300 font-medium"
                                }`}
                              >
                                {variant.shortBnName}
                              </span>
                            </span>
                            <span className="block text-[10px] font-latin uppercase tracking-wider text-frost-300/60 mt-0.5 truncate">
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
