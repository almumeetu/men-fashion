"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FiCheck, FiHome, FiPhone } from "react-icons/fi";
import { API_BASE_URL } from "@/config/general.config";
import { StorefrontSettingsProvider, useStorefrontSettings } from "@/components/StorefrontSettingsProvider";
import { DEFAULT_STOREFRONT_SETTINGS, normalizeStorefrontSettings, type StorefrontSettings } from "@/lib/storeSettings";

function OrderCompleteContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber");
  const message = searchParams.get("message");
  const settings = useStorefrontSettings();
  const phone = settings.helplinePhone;
  const logoSrc = settings.logoSrc;
  const brandName = settings.brandName;

  return (
    <div className="min-h-screen bg-obsidian-900 bg-grid-dark flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <Link href="/" className="relative z-10 mb-8">
        <Image
          src={logoSrc}
          alt={`${brandName} Outerwear`}
          width={200}
          height={40}
          unoptimized
          className="h-9 w-auto object-contain"
        />
      </Link>

      <div className="relative z-10 rounded-[5px] bg-white p-6 sm:p-9 lg:p-11 shadow-2xl max-w-2xl w-full text-center border border-ink/15">
        <div className="w-16 h-16 rounded-[5px] bg-emerald-700 flex items-center justify-center mx-auto mb-6">
          <FiCheck className="text-white text-3xl stroke-[2.5]" />
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-semibold text-obsidian-900 mb-3 leading-[1.35]">
          অর্ডার সফলভাবে গ্রহণ করা হয়েছে!
        </h1>

        <p className="font-body text-base sm:text-lg text-ink-600 mb-6 leading-[1.75]">
          {brandName} থেকে অর্ডার করার জন্য ধন্যবাদ। আমাদের প্রতিনিধি খুব শীঘ্রই আপনার নাম্বারে কল করে অর্ডারটি কনফার্ম করবেন।
        </p>

        {orderNumber && (
          <div className="rounded-[5px] bg-obsidian-900 text-white p-5 mb-6 border border-obsidian-700">
            <p className="text-xs sm:text-sm font-body text-frost-300 mb-1">
              অর্ডার ট্র্যাকিং নাম্বার
            </p>
            <p className="text-2xl sm:text-3xl font-latin font-bold text-brand-300 tracking-wider">
              #{orderNumber}
            </p>
          </div>
        )}

        {message && (
          <div className="rounded-[5px] bg-sky-50 p-4 mb-6 border border-sky-700/20">
            <p className="text-sky-900 font-body text-sm">{message}</p>
          </div>
        )}

        <div className="rounded-[5px] bg-frost-50 p-5 sm:p-6 mb-6 text-left border border-ink/10">
          <h3 className="font-display font-semibold text-base sm:text-lg text-obsidian-900 mb-3.5">
            পরবর্তী ধাপসমূহ:
          </h3>
          <ul className="space-y-3 font-body text-sm sm:text-base text-ink-700">
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-[5px] bg-brand-500 text-white flex items-center justify-center text-xs shrink-0 mt-0.5">
                <FiCheck className="w-3 h-3 stroke-[3]" />
              </span>
              <span>
                আমাদের প্রতিনিধি দ্রুত কল করে জ্যাকেটের কালার, সাইজ ও ডেলিভারি ঠিকানা কনফার্ম করবেন
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-[5px] bg-brand-500 text-white flex items-center justify-center text-xs shrink-0 mt-0.5">
                <FiCheck className="w-3 h-3 stroke-[3]" />
              </span>
              <span>
                কনফার্ম করার পর ২-৩ কার্যদিবসের মধ্যে আপনার ঠিকানায় ডেলিভারি পৌঁছে যাবে
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-[5px] bg-brand-500 text-white flex items-center justify-center text-xs shrink-0 mt-0.5">
                <FiCheck className="w-3 h-3 stroke-[3]" />
              </span>
              <span>
                সম্পূর্ণ ক্যাশ অন ডেলিভারি — জ্যাকেট হাতে পেয়ে কোয়ালিটি চেক করে মূল্য পরিশোধ করুন
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-[5px] bg-frost-50 p-4 mb-6 border border-ink/10 flex items-center justify-center gap-2.5 font-body">
          <FiPhone className="text-brand-500 text-lg shrink-0" />
          <p className="text-sm sm:text-base text-ink-700">
            যেকোনো সহায়তায় কল করুন:{" "}
            <a
              href={`tel:${phone}`}
              className="font-latin font-bold text-obsidian-900 hover:underline"
            >
              {phone}
            </a>
          </p>
        </div>

        <Link href="/" className="btn btn-primary w-full">
          <FiHome className="text-lg" />
          <span>হোমে ফিরে যান</span>
        </Link>
      </div>
    </div>
  );
}

export default function OrderCompletePage() {
  const [settings, setSettings] = useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  useEffect(() => {
    if (!API_BASE_URL) return;

    fetch(`${API_BASE_URL}/settings`)
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (payload) setSettings(normalizeStorefrontSettings(payload)); })
      .catch(() => undefined);
  }, []);
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-obsidian-900 flex items-center justify-center font-body text-frost-300">
          লোড হচ্ছে...
        </div>
      }
    >
      <StorefrontSettingsProvider value={settings}>
        <OrderCompleteContent />
      </StorefrontSettingsProvider>
    </Suspense>
  );
}
