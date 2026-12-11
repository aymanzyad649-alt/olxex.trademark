"use client";

import { useState } from "react";
import Link from "next/link";
import SearchBar from "./SearchBar";

type Slide = {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  accent: "wine" | "deep" | "gold";
};

const SLIDES: Slide[] = [
  {
    id: "main",
    badge: "سوق مصر الأول للإعلانات المبوبة",
    title: "بيع واشتري اللي محتاجه في كل مصر",
    subtitle:
      "سيارات، عقارات، موبايلات، أثاث ووظائف — تواصل مباشر مع البائع أو المشتري بدون وسطاء.",
    ctaLabel: "تصفّح كل الإعلانات",
    ctaHref: "/ads",
    secondaryLabel: "أضف إعلانك مجانًا",
    secondaryHref: "/ads/new",
    accent: "wine",
  },
  {
    id: "cars",
    badge: "سوق السيارات",
    title: "عربيتك الجديدة أو المستعملة على بُعد خطوة",
    subtitle:
      "قارن الأسعار والموديلات في القاهرة والإسكندرية والجيزة وكل المحافظات بسهولة.",
    ctaLabel: "تصفّح السيارات",
    ctaHref: "/ads?category=cars",
    secondaryLabel: "اعرض عربيتك للبيع",
    secondaryHref: "/ads/new",
    accent: "deep",
  },
  {
    id: "real-estate",
    badge: "سوق العقارات",
    title: "شقق وفيلات للبيع والإيجار من المالك مباشرة",
    subtitle:
      "ابحث بالمدينة والسعر المناسبين ليك في التجمع، الشيخ زايد، المعادي وأكتر.",
    ctaLabel: "استكشف العقارات",
    ctaHref: "/ads?category=real-estate",
    secondaryLabel: "أضف عقارك",
    secondaryHref: "/ads/new",
    accent: "gold",
  },
];

// بانر رئيسي بنمط دوبيزل مع الحفاظ على بالِت الألوان (عنابي + ذهبي + ورق دافي).
// جواه مربع بحث كبير زي الصفحة الرئيسية لدوبيزل، عشان الزائر يبدأ يبحث
// من غير ما ينزل للهيدر.
export default function HomeBanner({
  totalAds,
  categories,
}: {
  totalAds: number;
  categories: { id: string; name: string; slug: string }[];
}) {
  const [index, setIndex] = useState(0);

  // البانر مش بيلف لوحده — الشرائح بتتغيّر بالأسهم أو النقاط بس،
  // عشان الصفحة متتحركش تحت المستخدم وهو بيقرأ.

  const slide = SLIDES[index];
  const prevIndex = (index - 1 + SLIDES.length) % SLIDES.length;
  const nextIndex = (index + 1) % SLIDES.length;

  const surfaceClass =
    slide.accent === "wine"
      ? "bg-gradient-to-l from-wine via-wine-dark to-deep text-white"
      : slide.accent === "deep"
        ? "bg-gradient-to-l from-deep via-[#38161d] to-wine text-white"
        : "bg-gradient-to-l from-[#4a1822] via-wine to-[#8a5f26] text-white";

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-4 sm:px-5 sm:pt-5" aria-label="العروض الرئيسية">
      <div
        className={`relative overflow-hidden rounded-xl border border-wine-dark/20 shadow-sm transition-colors duration-500 ${surfaceClass}`}
      >
        {/* لمسة زخرفية خفيفة بالذهبي */}
        <div
          className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-gold/15 blur-2xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-20 right-1/3 h-48 w-48 rounded-full bg-gold/10 blur-2xl"
          aria-hidden
        />

        <div className="relative flex flex-col justify-between gap-6 px-6 py-7 sm:px-10 sm:py-9 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-black/15 px-3 py-1 text-[11px] font-bold text-gold-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
              {slide.badge}
            </span>

            <h1 className="mt-3 min-h-[2lh] font-display text-2xl font-bold leading-snug sm:text-4xl">
              {slide.title}
            </h1>

            <p className="mt-2 min-h-[2lh] max-w-lg text-[13px] leading-6 text-white/80 sm:text-[14px]">
              {slide.subtitle}
            </p>

            {/* البحث الكبير جوه البانر — أهم عنصر في واجهة دوبيزل */}
            <div className="mt-5">
              <SearchBar categories={categories} variant="hero" />
            </div>

            {/* على الموبايل الأزرار تحت بعض دايمًا عشان ارتفاع البانر ميتغيّرش بين الشرائح */}
            <div className="mt-4 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href={slide.ctaHref}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-[13px] font-bold text-deep transition hover:bg-[#c99e54]"
              >
                {slide.ctaLabel}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4" aria-hidden>
                  <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>

              <Link
                href={slide.secondaryHref}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-[13px] font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                + {slide.secondaryLabel}
              </Link>
            </div>
          </div>

          {/* إحصائية سريعة واختصارات على الديسكتوب زي بانر دوبيزل */}
          <div className="hidden shrink-0 flex-col items-end gap-3 lg:flex">
            <div className="rounded-xl border border-white/15 bg-black/20 px-5 py-4 text-center backdrop-blur-sm">
              <p className="text-[11px] font-semibold text-gold-soft">إعلانات نشطة الآن</p>
              <p className="mt-1 font-display text-3xl font-bold text-white">
                +{totalAds.toLocaleString("ar-EG")}
              </p>
              <p className="mt-0.5 text-[11px] text-white/70">في جميع أنحاء مصر</p>
            </div>

            <div className="flex items-center gap-2" dir="ltr">
              <button
                type="button"
                onClick={() => setIndex(prevIndex)}
                aria-label="الشريحة السابقة"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/20 text-white transition hover:bg-white/20"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setIndex(nextIndex)}
                aria-label="الشريحة التالية"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/20 text-white transition hover:bg-white/20"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* نقاط التنقل */}
        <div className="relative flex items-center justify-center gap-1.5 pb-3" role="tablist" aria-label="شرائح البانر">
          {SLIDES.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={item.badge}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-6 bg-gold" : "w-1.5 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
