"use client";

import { useRef } from "react";
import Link from "next/link";
import AdCard, { type AdCardData } from "./AdCard";
import CategoryIcon from "./CategoryIcon";

// صف إعلانات أفقي حسب القسم زي دوبيزل (سيارات، عقارات، موبايلات...)
// مع أزرار تمرير يمين وشمال على الشاشات الكبيرة.
export default function AdRail({
  title,
  slug,
  ads,
  favoriteIds,
}: {
  title: string;
  slug: string;
  ads: AdCardData[];
  favoriteIds: string[];
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const favSet = new Set(favoriteIds);

  if (ads.length === 0) return null;

  function scrollByDirection(direction: "next" | "prev") {
    const el = railRef.current;
    if (!el) return;
    // في RTL الاتجاه لليسار سالب ولليمين موجب.
    const step = Math.max(280, Math.floor(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === "next" ? -step : step,
      behavior: "smooth",
    });
  }

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-6 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-sand text-wine">
            <CategoryIcon slug={slug} className="h-5 w-5" />
          </span>
          <h2 className="font-display text-2xl font-bold text-ink sm:text-[26px]">
            المزيد في {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {ads.length > 3 && (
            <div className="hidden items-center gap-1.5 md:flex">
              <button
                type="button"
                onClick={() => scrollByDirection("prev")}
                aria-label={`السابق في ${title}`}
                className="grid h-8 w-8 place-items-center rounded-full border border-line bg-card text-ink/70 transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollByDirection("next")}
                aria-label={`التالي في ${title}`}
                className="grid h-8 w-8 place-items-center rounded-full border border-line bg-card text-ink/70 transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          )}

          <Link
            href={`/ads?category=${slug}`}
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-wine transition hover:text-wine-dark"
          >
            عرض المزيد
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5" aria-hidden>
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>

      <div ref={railRef} className="rail no-scrollbar mt-4 pb-1">
        {ads.map((ad) => (
          <div key={ad.id} className="w-[215px] sm:w-[255px] lg:w-[285px]">
            <AdCard ad={ad} favorited={favSet.has(ad.id)} />
          </div>
        ))}
      </div>
    </section>
  );
}
