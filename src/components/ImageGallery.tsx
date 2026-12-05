"use client";

import { useState } from "react";
import CategoryIcon from "./CategoryIcon";
import SmartImage from "./SmartImage";
import SwordHover from "./SwordHover";

// معرض صور الإعلان بإطار رفيع زي صفحات المجلات: صورة كبيرة + مصغّرات مربعة.
// الصور بحواف مدوّرة وهيكل ناعم بيبان لحد ما تحمّل.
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

  // لو الإعلان من غير صور، بنعرض أيقونة التصنيف على خلفية رملية
  if (images.length === 0) {
    return (
      <div className="rounded-3xl border border-line bg-card p-2">
        <div className="grid aspect-[4/3] w-full place-items-center rounded-2xl bg-sand text-wine/25">
          <CategoryIcon slug={categorySlug} className="h-20 w-20" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="rounded-3xl border border-line bg-card p-2">
        <div className="blade-card relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-sand">
          {/* key بيخلي الصورة تترسم من جديد لما نغيّر الصورة، فالهيكل يظهر تاني */}
          <SmartImage
            key={images[activeIndex]}
            src={images[activeIndex]}
            alt={`${title} - صورة ${activeIndex + 1}`}
            eager
            className="object-cover"
          />
          <SwordHover />
        </div>
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`عرض الصورة ${index + 1}`}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                index === activeIndex
                  ? "border-wine opacity-100"
                  : "border-transparent opacity-55 hover:opacity-100"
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
