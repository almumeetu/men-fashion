"use client";

import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { SITE_CONFIG } from "@/config/general.config";

const WhyChooseUsSection = () => {
  const title =
    process.env.NEXT_PUBLIC_WHY_CHOOSE_TITLE ||
    `কেন ${SITE_CONFIG.brandName} থেকে নিবেন?`;
  const buttonText =
    process.env.NEXT_PUBLIC_WHY_CHOOSE_BUTTON_TEXT || "অর্ডার করুন";
  const whatsappText = SITE_CONFIG.whatsappText;
  const whatsappPhone = SITE_CONFIG.whatsappPhone;
  const whatsappLink = SITE_CONFIG.whatsappLink;

  const reasons = [
    process.env.NEXT_PUBLIC_WHY_CHOOSE_1 ||
      "১০০% অরিজিনাল এক্সপোর্ট গ্রেড ফেব্রিক, কালার ও ফিনিশিংয়ের নিশ্চয়তা।",
    process.env.NEXT_PUBLIC_WHY_CHOOSE_2 ||
      "প্রতিটি জ্যাকেট কড়া কোয়ালিটি কন্ট্রোল ও ডাবল-স্টিচ চেক করে প্যাকিং করা হয়।",
    process.env.NEXT_PUBLIC_WHY_CHOOSE_3 ||
      "মধ্যস্বত্বভোগী ছাড়াই সরাসরি নিজেদের স্টুডিও কালেকশন — প্রিমিয়াম মান, সাশ্রয়ী দাম।",
    process.env.NEXT_PUBLIC_WHY_CHOOSE_4 ||
      "সারাদেশে ২-৩ দিনে দ্রুত হোম ডেলিভারি ও হাতে পেয়ে চেক করে পেমেন্টের সুবিধা।",
    process.env.NEXT_PUBLIC_WHY_CHOOSE_5 ||
      "সাইজ বা ফিটিংসে যেকোনো সমস্যা হলে ৩ দিনের মধ্যে ঝামেলামুক্ত ফ্রি এক্সচেঞ্জ।",
  ].filter(Boolean);

  const stats = [
    {
      value: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_1_VALUE || "100%",
      label: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_1_LABEL || "কোয়ালিটি গ্যারান্টি",
    },
    {
      value: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_2_VALUE || "2-3",
      label: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_2_LABEL || "দিনে হোম ডেলিভারি",
    },
    {
      value: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_3_VALUE || "3 DAYS",
      label: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_3_LABEL || "ফ্রি এক্সচেঞ্জ সুবিধা",
    },
    {
      value: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_4_VALUE || "COD",
      label: process.env.NEXT_PUBLIC_WHY_CHOOSE_STAT_4_LABEL || "হাতে পেয়ে পেমেন্ট",
    },
  ];

  return (
    <section className="relative overflow-hidden section-y bg-obsidian-900 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-50" />

      <div className="relative z-10 container-x max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className="font-display font-semibold text-white text-[24px] leading-[1.36] sm:text-3xl lg:text-[36px]">
            {title}
          </h2>
        </div>

        {/* Metrics Bar (5px radius) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 rounded-[5px] overflow-hidden border border-white/15 divide-y lg:divide-y-0 lg:divide-x divide-white/15 bg-white/[0.03] mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="px-4 py-5 text-center">
              <p className="font-latin text-2xl sm:text-3xl font-bold text-brand-300 leading-none mb-1.5">
                {stat.value}
              </p>
              <p className="font-body text-xs sm:text-sm text-frost-300">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Reasons Ledger (5px radius) */}
        <div className="grid grid-cols-1 md:grid-cols-2 rounded-[5px] overflow-hidden border border-white/15 bg-white/[0.02] mb-10">
          {reasons.map((reason, index) => {
            const isLastOdd =
              reasons.length % 2 === 1 && index === reasons.length - 1;
            return (
              <div
                key={index}
                className={`flex items-start gap-4 p-5 sm:p-6 border-b border-white/10 ${
                  index % 2 === 0 && !isLastOdd
                    ? "md:border-r md:border-white/10"
                    : ""
                } ${isLastOdd ? "md:col-span-2 border-b-0" : ""}`}
              >
                <span className="rounded-[5px] font-latin text-xs font-bold text-brand-400 border border-brand-400/40 px-2 py-1 shrink-0">
                  0{index + 1}
                </span>
                <p className="font-body text-[15px] text-frost-100 leading-[1.72]">
                  {reason}
                </p>
              </div>
            );
          })}
        </div>

        {/* Action Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-xl mx-auto">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost-dark w-full sm:w-auto px-6"
          >
            <FaWhatsapp className="w-5 h-5 shrink-0 text-[#4ADE80]" />
            <span className="text-sm font-normal text-frost-200">
              {whatsappText}:
            </span>
            <span className="font-latin font-semibold text-sm sm:text-base text-white tracking-wide">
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

export default WhyChooseUsSection;
