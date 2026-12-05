import type { Metadata } from "next";
import Link from "next/link";

// ميتا صفحة 404. Next بيضيف noindex تلقائيًا لصفحات 404 كمان.
export const metadata: Metadata = {
  title: "الصفحة مش موجودة",
  description: "الرابط اللي بتدور عليه مش موجود. ارجع للرئيسية أو تصفّح كل الإعلانات على أوكليكس.",
  robots: { index: false, follow: false },
};

// صفحة 404 اللي بتظهر لو الرابط غلط أو الإعلان اتحذف.
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center">
      <p className="text-[9px] font-bold tracking-[0.32em] text-gold" dir="ltr">
        NOT FOUND
      </p>

      <p className="mt-4 font-display text-[110px] font-bold leading-none text-wine">404</p>
      <span className="mt-3 h-[2px] w-16 bg-gold" aria-hidden />

      <h1 className="mt-5 font-display text-3xl font-bold">الصفحة مش موجودة</h1>
      <p className="mt-2 text-[12.5px] leading-7 text-muted">
        يمكن الرابط قديم أو الإعلان اتحذف. جرّب ترجع للرئيسية وتدوّر تاني.
      </p>

      <div className="mt-8 flex gap-3">
        <Link href="/" className="rounded-full border border-wine bg-wine px-6 py-2.5 text-[12px] font-bold text-white transition hover:bg-wine-dark">
          الرئيسية
        </Link>
        <Link
          href="/ads"
          className="rounded-full border border-line bg-card px-6 py-2.5 text-[12px] font-bold text-ink/70 transition hover:border-wine hover:text-wine"
        >
          كل الإعلانات
        </Link>
      </div>
    </div>
  );
}
