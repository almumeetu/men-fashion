"use client";

import Image from "next/image";
import Link from "next/link";
import { FiCheck, FiPhone, FiShoppingBag } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { Product } from "@/types/ProductType";
import { SITE_CONFIG } from "@/config/general.config";
import { isLegacyDemoProduct } from "@/utils/productUtils";

interface SizeChartSectionProps {
  products?: Product[];
}

const SizeChartSection = ({ products }: SizeChartSectionProps) => {
  const title =
    process.env.NEXT_PUBLIC_SIZE_CHART_TITLE || "জ্যাকেট সাইজ চার্ট নির্দেশিকা";
  const subtitle =
    process.env.NEXT_PUBLIC_SIZE_CHART_SUBTITLE ||
    "শীতকালে ভেতরে হুডি বা সোয়েটার পরার কথা ভেবে আরামদায়ক টেইলর্ড ফিট মাপ দেওয়া হয়েছে";
  const noteText =
    process.env.NEXT_PUBLIC_SIZE_CHART_NOTE ||
    "অর্ডার করার আগে নিচের চার্ট থেকে আপনার সঠিক সাইজ মিলিয়ে নিন। সাইজে কোনো সমস্যা হলে ৩ দিনের ভেতরে সহজেই এক্সচেঞ্জ করে নিতে পারবেন। প্রয়োজনে যোগাযোগ করুনঃ";
  const phone = SITE_CONFIG.helplinePhone;
  const whatsappText = SITE_CONFIG.whatsappText;
  const whatsappPhone = SITE_CONFIG.whatsappPhone;
  const whatsappLink = SITE_CONFIG.whatsappLink;
  const buttonText =
    process.env.NEXT_PUBLIC_SIZE_CHART_BUTTON_TEXT || "অর্ডার করুন";

  const apiSizeChart = products?.find(
    (p) =>
      (SITE_CONFIG.useApiMedia || !isLegacyDemoProduct(p)) &&
      p.media?.some((m) => m.collection_name === "size_chart" && m.original_url)
  )?.media?.find((m) => m.collection_name === "size_chart")?.original_url;

  const sizeChartImg =
    apiSizeChart ||
    process.env.NEXT_PUBLIC_SIZE_CHART_IMAGE ||
    "/images/jacket/jacket-size-guide.svg";

  return (
    <section
      id="size-chart"
      className="section-y bg-white border-b border-frost-200"
    >
      <div className="container-x">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className="section-heading">{title}</h2>
          <p className="section-subtitle mt-2">{subtitle}</p>
        </div>

        {/* Grid: Table + Technical Diagram (5px radius) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch max-w-6xl mx-auto mb-8">
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex-1 rounded-[5px] border border-ink/15 overflow-hidden bg-white shadow-card">
              <div className="px-5 py-4 bg-obsidian-900 text-white flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-sm sm:text-base">
                  মেজারমেন্ট চার্ট ({SITE_CONFIG.productSeries})
                </span>
                <span className="text-xs font-body text-frost-300">
                  সকল মাপ ইঞ্চিতে
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[420px] text-center font-body">
                  <thead>
                    <tr className="bg-frost-50 border-b border-ink/15 text-xs sm:text-sm text-ink-600">
                      <th className="p-3.5 text-left font-display font-semibold text-obsidian-900 border-r border-ink/10">
                        মাপের বিবরণ
                      </th>
                      <th className="p-3.5 font-latin font-bold text-obsidian-900 border-r border-ink/10">
                        M
                      </th>
                      <th className="p-3.5 font-latin font-bold text-obsidian-900 border-r border-ink/10">
                        L
                      </th>
                      <th className="p-3.5 font-latin font-bold text-obsidian-900 border-r border-ink/10">
                        XL
                      </th>
                      <th className="p-3.5 font-latin font-bold text-obsidian-900">
                        XXL
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-sm text-ink-700 divide-y divide-ink/10">
                    <tr className="hover:bg-frost-50 transition-colors">
                      <td className="p-3.5 text-left font-display font-medium text-obsidian-900 border-r border-ink/10">
                        বুকের মাপ (Chest Round)
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        42&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        44&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        46&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900">
                        48&quot;
                      </td>
                    </tr>
                    <tr className="hover:bg-frost-50 transition-colors">
                      <td className="p-3.5 text-left font-display font-medium text-obsidian-900 border-r border-ink/10">
                        লম্বা (Length)
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        26.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        27.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        28.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900">
                        29.5&quot;
                      </td>
                    </tr>
                    <tr className="hover:bg-frost-50 transition-colors">
                      <td className="p-3.5 text-left font-display font-medium text-obsidian-900 border-r border-ink/10">
                        কাঁধ (Shoulder)
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        18&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        19&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        20&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900">
                        21&quot;
                      </td>
                    </tr>
                    <tr className="hover:bg-frost-50 transition-colors">
                      <td className="p-3.5 text-left font-display font-medium text-obsidian-900 border-r border-ink/10">
                        হাতা লম্বা (Sleeve)
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        24.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        25.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900 border-r border-ink/10">
                        26.5&quot;
                      </td>
                      <td className="p-3.5 font-latin font-semibold text-obsidian-900">
                        27&quot;
                      </td>
                    </tr>
                    <tr className="bg-brand-50/50 hover:bg-brand-50/80 transition-colors">
                      <td className="p-3.5 text-left font-display font-medium text-brand-900 border-r border-ink/10">
                        প্রস্তাবিত ওজন (আনুমানিক)
                      </td>
                      <td className="p-3.5 font-latin text-xs sm:text-sm font-semibold text-brand-800 border-r border-ink/10">
                        55–65 kg
                      </td>
                      <td className="p-3.5 font-latin text-xs sm:text-sm font-semibold text-brand-800 border-r border-ink/10">
                        65–76 kg
                      </td>
                      <td className="p-3.5 font-latin text-xs sm:text-sm font-semibold text-brand-800 border-r border-ink/10">
                        76–88 kg
                      </td>
                      <td className="p-3.5 font-latin text-xs sm:text-sm font-semibold text-brand-800">
                        88–100 kg
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs text-ink-500 font-body mt-2.5 text-right">
              * ভেতরে মোটা হুডি পরতে চাইলে এক সাইজ বড় নেওয়ার পরামর্শ দেওয়া হয় (±0.5&quot; টলারেন্স)
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 rounded-[5px] bg-frost-50 border border-ink/15 p-4 flex flex-col items-center justify-center shadow-card">
              <div className="relative w-full aspect-[640/468]">
                <Image
                  src={sizeChartImg}
                  alt="Winter Jacket Size Guide Technical Diagram"
                  fill
                  unoptimized
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/images/jacket/jacket-size-guide.svg";
                  }}
                />
              </div>
              <div className="mt-3 flex items-center justify-center gap-2 flex-wrap text-[11px] sm:text-xs font-body text-ink-600">
                <span className="bg-white px-2.5 py-1 rounded-[5px] border border-ink/10">
                  Chest (বুক)
                </span>
                <span className="bg-white px-2.5 py-1 rounded-[5px] border border-ink/10">
                  Length (লম্বা)
                </span>
                <span className="bg-white px-2.5 py-1 rounded-[5px] border border-ink/10">
                  Shoulder (কাঁধ)
                </span>
                <span className="bg-white px-2.5 py-1 rounded-[5px] border border-ink/10">
                  Sleeve (হাতা)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Exchange Policy Bar (5px radius) */}
        <div className="max-w-6xl mx-auto mb-9 rounded-[5px] bg-frost-50 border border-ink/15 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 text-center sm:text-left">
            <div className="w-8 h-8 rounded-[5px] bg-emerald-700 text-white flex items-center justify-center shrink-0 mx-auto sm:mx-0">
              <FiCheck className="w-4 h-4 stroke-[2.5]" />
            </div>
            <p className="font-body text-xs sm:text-sm text-ink-700 leading-relaxed">
              {noteText}
            </p>
          </div>
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-2 rounded-[5px] bg-white border border-ink/20 px-4 py-2 text-sm font-latin font-bold text-obsidian-900 hover:border-obsidian-900 transition-colors shrink-0"
          >
            <FiPhone className="w-4 h-4 text-brand-500" />
            <span>{phone}</span>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-xl mx-auto">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp w-full sm:w-auto px-6"
          >
            <FaWhatsapp className="w-5 h-5 shrink-0 text-[#16A34A]" />
            <span className="text-sm font-normal">{whatsappText}:</span>
            <span className="font-latin font-bold text-sm sm:text-base tracking-wide">
              {whatsappPhone}
            </span>
          </a>

          <Link href="#order" className="btn btn-primary w-full sm:w-auto px-9">
            <FiShoppingBag className="w-4 h-4 shrink-0" />
            <span>{buttonText}</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default SizeChartSection;
