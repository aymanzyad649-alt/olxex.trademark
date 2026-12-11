"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CategoryOption = { id: string; name: string; slug: string };

// قائمة الموبايل: درج بينزلق من اليمين زي تطبيق دوبيزل.
export default function MobileMenu({
  categories,
  userName,
}: {
  categories: CategoryOption[];
  userName?: string | null;
}) {
  const [open, setOpen] = useState(false);

  // قفل سكرول الصفحة والدرج مفتوح
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // الهروب بيقفل الدرج
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="الأقسام والقائمة"
        aria-expanded={open}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-card text-ink/75 transition hover:border-wine/50 hover:text-wine md:hidden"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
          <circle cx="12" cy="5" r="1.7" />
          <circle cx="12" cy="12" r="1.7" />
          <circle cx="12" cy="19" r="1.7" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-deep/45 backdrop-blur-[2px]"
          />

          <div className="drop-in absolute inset-y-0 right-0 flex w-[86%] max-w-xs flex-col bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="font-display text-2xl font-bold text-wine">أوكليكس</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink/60"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted">الأقسام</p>
              <ul className="space-y-1">
                <li>
                  <Link href="/ads" onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2.5 text-[13.5px] font-bold text-ink/80 transition hover:bg-sand hover:text-wine">
                    كل الإعلانات
                  </Link>
                </li>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/ads?category=${category.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-2 py-2.5 text-[13.5px] font-semibold text-ink/70 transition hover:bg-sand hover:text-wine"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>

              <p className="mb-2 mt-6 text-[10px] font-bold uppercase tracking-widest text-muted">حسابي</p>
              <ul className="space-y-1">
                <li>
                  <Link href="/favorites" onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2.5 text-[13.5px] font-semibold text-ink/70 transition hover:bg-sand hover:text-wine">
                    المفضلة
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2.5 text-[13.5px] font-semibold text-ink/70 transition hover:bg-sand hover:text-wine">
                    إعلاناتي
                  </Link>
                </li>
              </ul>
            </div>

            <div className="border-t border-line p-4">
              <Link
                href="/ads/new"
                onClick={() => setOpen(false)}
                className="btn btn-primary h-11 w-full text-[13px]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4" aria-hidden>
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
                أضف إعلان مجانًا
              </Link>

              {!userName && (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="mt-2 block py-2 text-center text-[12.5px] font-bold text-wine"
                >
                  تسجيل الدخول
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
