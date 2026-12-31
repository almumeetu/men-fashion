"use client";

import Image from "next/image";
import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";
import { Product } from "@/types/ProductType";
import { getProductColorInfo, getProductImage } from "@/utils/productUtils";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";

interface WhyDifferentSectionProps {
  products?: Product[];
}

const englishText = (value: string, fallback: string) =>
  value && !/[\u0980-\u09FF]/.test(value) ? value : fallback;

const WhyDifferentSection = ({ products }: WhyDifferentSectionProps) => {
  const settings = useStorefrontSettings();
  const title = englishText(
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_TITLE ||
      `${settings.brandName} ${settings.productSeries} — Why It Stands Out`,
    "Designed for Winter, Made for Comfort"
  );
  const subtitle = englishText(
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_SUBTITLE ||
      "Winter-ready protection, comfort, and modern style—crafted with care in every stitch, zipper, and layer of insulation.",
    "Winter-ready protection, comfort, and modern style—crafted with care in every detail."
  );
  const detailImage =
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_DETAIL_IMAGE ||
    "/images/jacket/jacket-detail.jpg";
  const detailCaption = englishText(
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_DETAIL_CAPTION ||
      "Water-repellent ripstop shell · PU-sealed zipper · soft polar-fleece lining",
    "Built with durable, weather-ready materials."
  );
  const buttonText = englishText(
    process.env.NEXT_PUBLIC_WHY_DIFFERENT_BUTTON_TEXT || "Order now",
    "Order now"
  );

  const features = [
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_1 ||
        "Water- and wind-resistant matte ripstop outer shell",
      "Water- and wind-resistant matte ripstop outer shell"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_2 ||
        "380 GSM high-density thermal insulation for lasting warmth",
      "380 GSM high-density thermal insulation for lasting warmth"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_3 ||
        "Soft brushed polar-fleece lining for all-day comfort",
      "Soft brushed polar-fleece lining for all-day comfort"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_4 ||
        "Removable structured storm hood and raised stand collar",
      "Removable structured storm hood and raised stand collar"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_5 ||
        "PU-sealed waterproof zipper and durable double-stitched seams",
      "PU-sealed waterproof zipper and durable double-stitched seams"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_6 ||
        "Adjustable Velcro storm cuffs help block cold drafts",
      "Adjustable Velcro storm cuffs help block cold drafts"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_7 ||
        "Deep fleece-lined hand pockets and a secure inner chest pocket",
      "Deep fleece-lined hand pockets and a secure inner chest pocket"
    ),
    englishText(
      process.env.NEXT_PUBLIC_WHY_DIFFERENT_FEATURE_8 ||
        "Available in M, L, XL, and XXL, with room to layer over winter clothing",
      "Available in M, L, XL, and XXL, with room to layer over winter clothing"
    ),
  ];

  const fallbackGallery = [
    {
      src: "/images/ingg/lp-img4.png",
      alt: "Obsidian Black Apex Parka",
      label: "Obsidian Black",
    },
    {
      src: "/images/ingg/lp-img3.png",
      alt: "Alpine Olive Apex Parka",
      label: "Alpine Olive",
    },
    {
      src: "/images/ingg/lp-img2.png",
      alt: "Midnight Navy Apex Parka",
      label: "Midnight Navy",
    },
  ];

  const galleryImages =
    products && products.length > 0
      ? products.slice(0, 3).map((p, idx) => {
          const info = getProductColorInfo(
            p,
            idx,
            settings.brandName,
            settings.productSeries
          );
          const fallback = fallbackGallery[idx % fallbackGallery.length];
          return {
            src: getProductImage(p, idx),
            alt: englishText(info.productTitle, fallback.alt),
            label: englishText(info.name, fallback.label),
            fallbackSrc: fallback.src,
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
          <p className="section-subtitle mt-3 font-medium">{subtitle}</p>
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
                  <span className="font-body text-[15px] font-medium text-ink-800 leading-relaxed">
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
