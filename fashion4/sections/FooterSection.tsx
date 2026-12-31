"use client";

import Image from "next/image";
import Link from "next/link";
import { FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";

const FooterSection = () => {
  const settings = useStorefrontSettings();
  const phone = settings.helplinePhone;
  const whatsappPhone = settings.whatsappPhone;
  const whatsappLink = settings.whatsappLink;
  const logoSrc = settings.logoSrc;
  const tagline =
    process.env.NEXT_PUBLIC_FOOTER_TAGLINE ||
    "তীব্র শীতের জন্য প্রিমিয়াম ওয়াটার-রেপেলেন্ট, উইন্ডপ্রুফ এবং 380 GSM থার্মাল ইনসুলেটেড আউটারওয়্যার কালেকশন।";
  const supportHours =
    process.env.NEXT_PUBLIC_SUPPORT_HOURS ||
    "সকাল ১০টা – রাত ১০টা (সপ্তাহে ৭ দিন)";
  const currentYear = new Date().getFullYear();
  const copyright =
    process.env.NEXT_PUBLIC_FOOTER_COPYRIGHT ||
    `${settings.brandName} © ${currentYear}. All Rights Reserved.`;

  return (
    <footer className="bg-obsidian-950 text-frost-300 border-t border-white/10 pb-24 lg:pb-0">
      <div className="container-x py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <Image
              src={logoSrc}
              alt={`${settings.brandName} Outerwear`}
              width={200}
              height={40}
              unoptimized
              className="h-9 w-auto object-contain mb-3.5"
            />
            <p className="font-body text-sm text-frost-300/75 leading-relaxed max-w-sm">
              {tagline}
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-xs uppercase tracking-[0.14em] font-semibold text-white mb-3.5">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm font-body text-frost-300/75">
              <li>
                <Link href="#features" className="hover:text-white transition-colors">
                  Features & Materials
                </Link>
              </li>
              <li>
                <Link href="#reviews" className="hover:text-white transition-colors">
                  Customer Reviews
                </Link>
              </li>
              <li>
                <Link href="#size-chart" className="hover:text-white transition-colors">
                  Size Guide
                </Link>
              </li>
              <li>
                <Link href="#order" className="hover:text-white transition-colors">
                  Order Now
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-display text-xs uppercase tracking-[0.14em] font-semibold text-white mb-3.5">
              Support & Contact
            </h4>
            <div className="space-y-2.5 text-sm font-body">
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-2.5 text-frost-200 hover:text-brand-300 transition-colors"
              >
                <FiPhone className="w-4 h-4 text-brand-400 shrink-0" />
                <span className="font-latin font-semibold tracking-wide">
                  {phone}
                </span>
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-frost-200 hover:text-emerald-400 transition-colors"
              >
                <FaWhatsapp className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <span className="font-latin font-semibold tracking-wide">
                  {whatsappPhone}
                </span>
              </a>
              <p className="text-xs text-frost-300/60 pt-1">{supportHours}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-frost-300/60 font-body">
          <p>{copyright.replace("{year}", currentYear.toString())}</p>
          <p>Cash on Delivery · Nationwide Home Delivery</p>
        </div>
        <p className="mt-3 text-center text-xs text-frost-300/60 font-body">
          A product by{" "}
          <a
            href="https://webdevss.tech/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-300/80 hover:text-white transition-colors"
          >
            WebDev Software Solutions
          </a>
        </p>
      </div>
    </footer>
  );
};

export default FooterSection;
