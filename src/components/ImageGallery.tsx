"use client";

import { useState } from "react";
import CategoryIcon from "./CategoryIcon";
import SmartImage from "./SmartImage";

// معرض صور الإعلان بنمط دوبيزل: صورة رئيسية بإطار نظيف، أسهم تنقل، عداد صور، ومصغّرات.
export default function ImageGallery({
  images,
  title,
  categorySlug,
}: {
  images: string[];
  title: string;
  categorySlug: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-card p-2">
        <div className="grid aspect-[4/3] w-full place-items-center rounded-lg bg-sand text-wine/25">
          <CategoryIcon slug={categorySlug} className="h-20 w-20" />
        </div>
      </div>
    );
  }

  const prevIndex = (activeIndex - 1 + images.length) % images.length;
  const nextIndex = (activeIndex + 1) % images.length;

  return (
    <div>
      <div className="rounded-xl border border-line bg-card p-2">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-sand">
          <SmartImage
            key={images[activeIndex]}
            src={images[activeIndex]}
            alt={`${title} - صورة ${activeIndex + 1}`}
            eager
            className="object-cover"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveIndex(prevIndex)}
                aria-label="الصورة السابقة"
                className="absolute right-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line/80 bg-card/90 text-ink shadow-sm backdrop-blur transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setActiveIndex(nextIndex)}
                aria-label="الصورة التالية"
                className="absolute left-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line/80 bg-card/90 text-ink shadow-sm backdrop-blur transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <span
                dir="ltr"
                className="absolute bottom-3 left-3 z-10 rounded-full bg-deep/75 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm"
              >
                {activeIndex + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`عرض الصورة ${index + 1}`}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                index === activeIndex
                  ? "border-wine opacity-100"
                  : "border-line opacity-60 hover:opacity-100"
              }`}
            >
              <SmartImage src={image} alt="" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
