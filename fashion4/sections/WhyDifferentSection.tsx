"use client";

import Image from "next/image";
import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";
import { Product } from "@/types/ProductType";
import { getProductColorInfo, getProductImage } from "@/utils/productUtils";

interface WhyDifferentSectionProps {
  products?: Product[];
}

const WhyDifferentSection = ({ products }: WhyDifferentSectionProps) => {
  const title =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_TITLE ||
    "কেন FROSTLINE অ্যাপেক্স পার্কা অন্যদের থেকে আলাদা";
  const subtitle =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_SUBTITLE ||
    "প্রতিটি স্টিচ, জিপার ও লাইনিং বাছাই করা হয়েছে বাংলাদেশের শীত ও দৈনন্দিন স্মার্ট লুকের কথা মাথায় রেখে।";
  const detailImage =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_DETAIL_IMAGE ||
    "/images/jacket/jacket-detail.jpg";
  const detailCaption =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_DETAIL_CAPTION ||
    "রিপস্টপ ওয়াটার-রেপেলেন্ট শেল · সিলড জিপার · পোলার ফ্লিস";
  const buttonText =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_BUTTON_TEXT || "অর্ডার করুন";

  const features = [
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_1 ||
      "ওয়াটার-রেপেলেন্ট ও উইন্ডপ্রুফ ম্যাট আউটার শেল",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_2 ||
      "380 GSM হাই-ডেনসিটি থার্মাল ইনসুলেশন ফিলিং",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_3 ||
      "ভেতরে আল্ট্রা-সফট ও উষ্ণ পোলার ফ্লিস লাইনিং",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_4 ||
      "ডিট্যাচেবল স্ট্রাকচার্ড স্টর্ম হুড ও হাই-কলার প্রটেকশন",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_5 ||
      "সিলড ম্যাট ওয়াটারপ্রুফ জিপার ও রিইনফোর্সড সেলাই",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_6 ||
      "অ্যাডজাস্টেবল ভেলক্রো স্টর্ম কাফ — বাতাস ঢুকতে দেয় না",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_7 ||
      "গভীর সাইড পকেট ও নিরাপদ ইনার চেস্ট পকেট",
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_8 ||
      "M, L, XL, XXL — আধুনিক টেইলর্ড ফিট সাইজ",
  ].filter(Boolean);

  const fallbackGallery = [
    {
      src: "/images/jacket/jacket-black.jpg",
      alt: "Obsidian Black Apex Parka",
      label: "অবসিডিয়ান ব্ল্যাক",
    },
    {
      src: "/images/jacket/jacket-olive.jpg",
      alt: "Alpine Olive Apex Parka",
      label: "অ্যালপাইন অলিভ",
    },
    {
      src: "/images/jacket/jacket-navy.jpg",
      alt: "Midnight Navy Apex Parka",
      label: "মিডনাইট নেভি",
    },
  ];

  const galleryImages =
    products && products.length > 0
      ? products.slice(0, 3).map((p, idx) => {
          const info = getProductColorInfo(p, idx);
          return {
            src: getProductImage(p, idx),
            alt: info.productTitle,
            label: info.bnName,
            fallbackSrc: fallbackGallery[idx]?.src || fallbackGallery[0].src,
          };
        })
      : fallbackGallery;

  return (
    <section
      id="features"
      className="section-y bg-frost-50 bg-grid-light border-b border-frost-200"
    >
      <div className="container-x">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <h2 className="section-heading">{title}</h2>
          <p className="section-subtitle mt-3">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Numbered Feature Ledger (5px radius) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-[5px] overflow-hidden border border-ink/10 bg-white divide-y divide-ink/10 shadow-card">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start gap-4 px-4 sm:px-5 py-3.5 hover:bg-frost-50 transition-colors"
                >
                  <span className="font-latin text-xs font-bold text-brand-600 pt-1 shrink-0">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-body text-[15px] text-ink-800 leading-relaxed">
                    {feature}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <Link href="#order" className="btn btn-primary w-full sm:w-auto px-9">
                <FiShoppingBag className="w-4 h-4 shrink-0" />
                <span>{buttonText}</span>
              </Link>
            </div>
          </div>

          {/* Right: Editorial Bento Gallery (5px radius) */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="relative aspect-[16/9] w-full rounded-[5px] overflow-hidden bg-obsidian-900 border border-ink/15 shadow-card group">
              <Image
                src={detailImage}
                alt={detailCaption}
                fill
                sizes="(max-width: 1024px) 94vw, 680px"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/85 via-obsidian-950/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5">
                <p className="font-display text-sm sm:text-base font-semibold text-white">
                  {detailCaption}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {galleryImages.map((image, index) => (
                <div
                  key={index}
                  className="group relative aspect-[3/4] w-full rounded-[5px] overflow-hidden bg-obsidian-800 border border-ink/15"
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="(max-width: 640px) 30vw, 220px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                    onError={(e) => {
                      const fb = (image as { fallbackSrc?: string })
                        .fallbackSrc;
                      if (fb) {
                        const target = e.target as HTMLImageElement;
                        target.src = fb;
                      }
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-obsidian-950/85 to-transparent" />
                  <span className="absolute bottom-2.5 left-2.5 right-2.5 font-display text-[11px] sm:text-xs font-medium text-white truncate">
                    {image.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyDifferentSection;
