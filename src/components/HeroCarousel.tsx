"use client";

import { useState } from "react";
import { formatPrice, parseImages } from "@/lib/utils";
import CategoryIcon from "./CategoryIcon";
import SmartImage from "./SmartImage";
import SwordHover from "./SwordHover";

type Slide = {
  id: string;
  title: string;
  price: number;
  city: string;
  images: string;
  category: { slug: string } | null;
};

const slideNumber = new Intl.NumberFormat("ar-EG", {
  minimumIntegerDigits: 2,
  useGrouping: false,
});

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-3xl border border-line bg-card font-display text-lg text-muted">
        لسه مفيش إعلانات
      </div>
    );
  }

  const active = slides[activeIndex];
  const image = parseImages(active.images)[0];
  const previousIndex = (activeIndex - 1 + slides.length) % slides.length;
  const nextIndex = (activeIndex + 1) % slides.length;

  return (
    <div
      className="mx-auto w-full max-w-[470px] md:mx-0"
      role="region"
      aria-label="إعلانات مميزة"
      aria-roledescription="عارض إعلانات"
    >
      <div className="blade-card rounded-3xl border border-line bg-card p-3">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand">
          {image ? (
            <SmartImage
              key={image}
              src={image}
              alt={active.title}
              eager
              className="object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-wine/25">
              <CategoryIcon slug={active.category?.slug ?? ""} className="h-16 w-16" />
            </div>
          )}
          <SwordHover />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <h2 className="line-clamp-1 min-w-0 font-display text-xl font-bold leading-8">
            {active.title}
          </h2>
          <span
            className="shrink-0 font-display text-sm text-muted"
            dir="ltr"
            aria-label={`الشريحة ${activeIndex + 1} من ${slides.length}`}
          >
            {slideNumber.format(activeIndex + 1)} / {slideNumber.format(slides.length)}
          </span>
        </div>
        <p className="mt-0.5 text-[12px] text-muted">
          {formatPrice(active.price)} · {active.city}
        </p>

        {slides.length > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3" dir="ltr">
            <button
              type="button"
              onClick={() => setActiveIndex(previousIndex)}
              aria-label="الإعلان السابق"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition hover:border-wine hover:text-wine focus-visible:outline-wine"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden>
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div className="flex items-center gap-2" role="group" aria-label="اختيار إعلان">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`اعرض الإعلان: ${slide.title}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  className={`h-2.5 rounded-full transition-all ${
                    index === activeIndex ? "w-6 bg-wine" : "w-2.5 bg-line hover:bg-gold"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveIndex(nextIndex)}
              aria-label="الإعلان التالي"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition hover:border-wine hover:text-wine focus-visible:outline-wine"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden>
                <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
