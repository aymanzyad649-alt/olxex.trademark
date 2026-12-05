"use client";

import { useEffect, useRef } from "react";

// غلاف بسيط للفلاتر: على الموبايل بيقفلها أول ما الصفحة تفتح عشان النتائج
// تبان فورًا، وعلى الشاشات الكبيرة بتفضل مفتوحة زي فهرس جانبي.
export default function CollapsibleFilters({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    // matchMedia بتتشيك مرة واحدة عند التحميل، مش مع كل تغيير في المقاس.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      ref.current?.removeAttribute("open");
    }
  }, []);

  return (
    <details ref={ref} open className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-line bg-card px-4 py-3 text-[12px] font-bold lg:hidden [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4 text-wine" aria-hidden>
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
          الفلاتر
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-gold transition group-open:rotate-180" aria-hidden>
          <path d="m7 10 5 5 5-5" strokeLinecap="round" />
        </svg>
      </summary>

      {children}
    </details>
  );
}
