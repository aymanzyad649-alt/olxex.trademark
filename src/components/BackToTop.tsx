"use client";

import { useEffect, useState } from "react";

// زرار «العودة إلى الأعلى» زي دوبيزل: بيظهر بعد ما المستخدم ينزل شوية
// في الصفحة، وبيطلع بنعومة بدل ما يبقى ثابت على الشاشة طول الوقت.
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 640);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="العودة إلى الأعلى"
      title="العودة إلى الأعلى"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed bottom-6 right-5 z-40 hidden h-11 w-11 place-items-center rounded-full border border-line bg-card text-wine shadow-[0_10px_24px_-12px_rgba(33,27,20,0.55)] transition-all duration-300 hover:border-wine hover:bg-wine hover:text-white md:grid ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4" aria-hidden>
        <path d="m18 15-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
