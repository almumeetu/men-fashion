"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/navigation";
import {
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiMapPin,
  FiShoppingBag,
  FiStar,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useStorefrontSettings } from "@/components/StorefrontSettingsProvider";

interface ReviewItem {
  id: number;
  name: string;
  city: string;
  color: string;
  dotClass: string;
  size: string;
  fit: string;
  rating: number;
  date: string;
  quote: string;
}

const rawReviews: ReviewItem[] = [
  {
    id: 1,
    name: "তানভীর আহমেদ",
    city: "উত্তরা, ঢাকা",
    color: "অবসিডিয়ান ব্ল্যাক",
    dotClass: "bg-[#14171C] border-neutral-500",
    size: "L",
    fit: "একদম পারফেক্ট ফিট",
    rating: 5,
    date: "১২ ডিসেম্বর ২০২৬",
    quote:
      "সকালে বাইক চালানোর সময় বাতাস একদমই ঢোকে না। জিপার আর স্টর্ম কাফের ফিনিশিং দেখে মনে হয়েছে ইন্টারন্যাশনাল ব্র্যান্ডের জ্যাকেট।",
  },
  {
    id: 2,
    name: "মাহমুদুল হাসান",
    city: "আগ্রাবাদ, চট্টগ্রাম",
    color: "অ্যালপাইন অলিভ",
    dotClass: "bg-[#3F4A38] border-[#56634D]",
    size: "XL",
    fit: "কমফোর্টেবল ফিট",
    rating: 5,
    date: "৮ ডিসেম্বর ২০২৬",
    quote:
      "অলিভ কালারটা ছবিতে যেমন দেখেছি বাস্তবে তারচেয়েও বেশি প্রিমিয়াম। ভেতরের পোলার ফ্লিস লাইনিংটা খুব নরম আর ওজনও একদমই ভারী না।",
  },
  {
    id: 3,
    name: "সাকিব আল ইসলাম",
    city: "জিন্দাবাজার, সিলেট",
    color: "মিডনাইট নেভি",
    dotClass: "bg-[#1B2B44] border-[#334B6E]",
    size: "M",
    fit: "পারফেক্ট ফিট",
    rating: 5,
    date: "৩ ডিসেম্বর ২০২৬",
    quote:
      "সিলেটের কুয়াশা ও হালকা বৃষ্টিতে পরেছি — বাইরে পানি একদমই আটকায় না। ৩৮০ জিএসএম ইনসুলেশনের কারণে ভেতরে দারুণ উষ্ণতা থাকে।",
  },
  {
    id: 4,
    name: "রাফিউজ্জামান চৌধুরী",
    city: "ধানমন্ডি, ঢাকা",
    color: "অবসিডিয়ান ব্ল্যাক",
    dotClass: "bg-[#14171C] border-neutral-500",
    size: "L",
    fit: "স্মার্ট টেইলর্ড ফিট",
    rating: 5,
    date: "২৮ নভেম্বর ২০২৬",
    quote:
      "অফিস ও ক্যাজুয়াল দুই জায়গাতেই পরা যায়। হুডটা খুলে নিলে ক্লিন মিনিমাল লুক দেয়। ক্যাশ অন ডেলিভারিতে চেক করে নিয়েছি, পুরোপুরি সন্তুষ্ট।",
  },
  {
    id: 5,
    name: "ইমরান হোসেন",
    city: "সাহেববাজার, রাজশাহী",
    color: "অ্যালপাইন অলিভ",
    dotClass: "bg-[#3F4A38] border-[#56634D]",
    size: "XXL",
    fit: "একদম ঠিকঠাক সাইজ",
    rating: 5,
    date: "২২ নভেম্বর ২০২৬",
    quote:
      "রাজশাহীর তীব্র শীতের জন্য নিয়েছিলাম। সেলাইয়ের মান আর ইনার চেস্ট পকেটটা খুবই কাজের। প্রাইস অনুযায়ী কোয়ালিটি সেরা।",
  },
  {
    id: 6,
    name: "ফারহান করিম",
    city: "বনানী, ঢাকা",
    color: "মিডনাইট নেভি",
    dotClass: "bg-[#1B2B44] border-[#334B6E]",
    size: "L",
    fit: "পারফেক্ট ফিট",
    rating: 5,
    date: "১৮ নভেম্বর ২০২৬",
    quote:
      "নিজের জন্য ব্ল্যাক আর ভাইয়ের জন্য নেভি কালার অর্ডার করেছিলাম। ২ দিনের ভেতরে ডেলিভারি পেয়েছি, প্যাকেজিংও খুব পরিচ্ছন্ন ছিল।",
  },
];

const CustomerReviewsSection = () => {
  const settings = useStorefrontSettings();
  const swiperRef = useRef<SwiperType | null>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);

  const title =
    process.env.NEXT_PUBLIC_TESTIMONIALS_TITLE ||
    "আমাদের কাস্টমারদের বাস্তব অভিজ্ঞতা";
  const subtitle =
    process.env.NEXT_PUBLIC_TESTIMONIALS_SUBTITLE ||
    "সারাদেশের শত শত কাস্টমারের বাস্তব মতামত ও রেটিং";
  const ratingScore = process.env.NEXT_PUBLIC_RATING_SCORE || "4.9";
  const ratingCountLabel =
    process.env.NEXT_PUBLIC_RATING_COUNT_LABEL || "১,২০০+ সন্তুষ্ট ক্রেতা";
  const whatsappText = settings.whatsappText;
  const whatsappPhone = settings.whatsappPhone;
  const whatsappLink = settings.whatsappLink;
  const buttonText =
    process.env.NEXT_PUBLIC_REVIEWS_BUTTON_TEXT || "অর্ডার করুন";

  const reviews = [...rawReviews, ...rawReviews];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedReview(null);
      }
    };

    if (selectedReview) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [selectedReview]);

  return (
    <section
      id="reviews"
      className="section-y bg-white border-b border-frost-200"
    >
      <div className="container-x">
        {/* Header with Rating Block */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div>
            <h2 className="section-heading">{title}</h2>
            <p className="section-subtitle mt-2">{subtitle}</p>
          </div>

          <div className="inline-flex items-center gap-4 self-start md:self-auto rounded-[5px] border border-ink/15 bg-frost-50 px-5 py-3.5">
            <div>
              <div className="font-latin text-2xl sm:text-3xl font-bold text-obsidian-900 leading-none">
                {ratingScore}
                <span className="text-sm font-medium text-ink-500">/5</span>
              </div>
              <div className="flex items-center gap-0.5 text-brand-500 mt-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FiStar key={i} className="w-3.5 h-3.5 fill-brand-500" />
                ))}
              </div>
            </div>
            <div className="h-9 w-px bg-frost-300" />
            <div className="text-xs sm:text-sm font-body text-ink-600">
              <p className="font-semibold text-obsidian-900">{ratingCountLabel}</p>
              <p>১০০% ভেরিফাইড অর্ডার</p>
            </div>
          </div>
        </div>

        {/* Swiper Carousel */}
        <div className="relative group mb-10">
          <button
            ref={prevRef}
            onClick={() => swiperRef.current?.slidePrev()}
            type="button"
            aria-label="Previous review"
            className="hidden sm:flex absolute -left-4 lg:-left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[5px] bg-white items-center justify-center shadow-md hover:bg-obsidian-900 hover:text-white border border-ink/15 cursor-pointer z-20 transition-colors text-obsidian-900"
          >
            <FiChevronLeft className="w-5 h-5" />
          </button>

          <button
            ref={nextRef}
            onClick={() => swiperRef.current?.slideNext()}
            type="button"
            aria-label="Next review"
            className="hidden sm:flex absolute -right-4 lg:-right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[5px] bg-white items-center justify-center shadow-md hover:bg-obsidian-900 hover:text-white border border-ink/15 cursor-pointer z-20 transition-colors text-obsidian-900"
          >
            <FiChevronRight className="w-5 h-5" />
          </button>

          <Swiper
            modules={[Navigation, Autoplay]}
            spaceBetween={16}
            slidesPerView={1}
            centeredSlides={false}
            loop={true}
            speed={750}
            autoplay={{
              delay: 3800,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            navigation={{
              prevEl: prevRef.current,
              nextEl: nextRef.current,
            }}
            breakpoints={{
              0: { slidesPerView: 1.08, spaceBetween: 12 },
              540: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 20 },
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            className="w-full py-2"
          >
            {reviews.map((review, index) => (
              <SwiperSlide key={`${review.id}-${index}`} className="!h-auto">
                <button
                  type="button"
                  onClick={() => setSelectedReview(review)}
                  className="w-full h-full text-left flex flex-col justify-between rounded-[5px] border border-ink/10 bg-frost-50/70 hover:bg-white p-6 hover:border-obsidian-900 hover:shadow-card transition-all duration-200 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-0.5 text-brand-500">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <FiStar
                            key={i}
                            className="w-4 h-4 fill-brand-500"
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-body text-ink-400">
                        {review.date}
                      </span>
                    </div>

                    <p className="font-body text-[15px] text-ink-800 leading-[1.78] mb-5">
                      “{review.quote}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-ink/10 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-body">
                      <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-ink/10 bg-white px-2.5 py-0.5 text-ink-700">
                        <span
                          className={`w-2 h-2 rounded-[2px] border ${review.dotClass}`}
                        />
                        {review.color}
                      </span>
                      <span className="inline-flex items-center rounded-[5px] border border-ink/10 bg-white px-2.5 py-0.5 text-ink-700 font-latin font-semibold">
                        Size {review.size}
                      </span>
                      <span className="text-emerald-800 font-medium">
                        · {review.fit}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-display font-semibold text-sm sm:text-base text-obsidian-900">
                          {review.name}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-ink-500 font-body">
                          <FiMapPin className="w-3 h-3 shrink-0" />
                          <span>{review.city}</span>
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-[5px] text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-700/20 px-2.5 py-1">
                        <FiCheckCircle className="w-3 h-3" />
                        ভেরিফাইড
                      </span>
                    </div>
                  </div>
                </button>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Action Strip */}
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

      {/* Review Modal (5px radius) */}
      {selectedReview && (
        <div
          className="fixed inset-0 z-50 bg-obsidian-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedReview(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-lg w-full rounded-[5px] bg-white p-6 sm:p-8 shadow-2xl border border-ink/15"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedReview(null)}
              type="button"
              aria-label="Close modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-[5px] bg-frost-100 hover:bg-obsidian-900 hover:text-white text-ink-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-0.5 text-brand-500 mb-4">
              {Array.from({ length: selectedReview.rating }).map((_, i) => (
                <FiStar key={i} className="w-5 h-5 fill-brand-500" />
              ))}
            </div>

            <p className="font-body text-lg text-obsidian-900 leading-[1.8] mb-6">
              “{selectedReview.quote}”
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs font-body mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-ink/15 bg-frost-50 px-3 py-1 text-ink-700">
                <span
                  className={`w-2.5 h-2.5 rounded-[2px] border ${selectedReview.dotClass}`}
                />
                {selectedReview.color}
              </span>
              <span className="rounded-[5px] border border-ink/15 bg-frost-50 px-3 py-1 font-latin font-semibold text-ink-700">
                Size {selectedReview.size}
              </span>
              <span className="rounded-[5px] bg-emerald-50 border border-emerald-700/20 px-3 py-1 text-emerald-800 font-medium">
                {selectedReview.fit}
              </span>
            </div>

            <div className="pt-4 border-t border-ink/10 flex items-center justify-between">
              <div>
                <p className="font-display font-semibold text-base text-obsidian-900">
                  {selectedReview.name}
                </p>
                <p className="text-xs text-ink-500 font-body">
                  {selectedReview.city} · {selectedReview.date}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-[5px] text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-700/20 px-3 py-1">
                <FiCheckCircle className="w-3.5 h-3.5" />
                ভেরিফাইড ক্রেতা
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default CustomerReviewsSection;
