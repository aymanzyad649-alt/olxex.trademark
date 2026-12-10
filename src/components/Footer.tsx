import Link from "next/link";
import { SITE_EMAIL, SITE_PHONE } from "@/lib/constants";

// فوتر بنمط دوبيزل: خلفية فاتحة، أعمدة روابط صغيرة، وشريط سفلي رفيع.
export default function Footer() {
  const columns = [
    {
      title: "أوكليكس",
      links: [
        { label: "عن أوكليكس", href: "/" },
        { label: "كل الإعلانات", href: "/ads" },
        { label: "أضف إعلانك", href: "/ads/new" },
        { label: "المفضلة", href: "/favorites" },
      ],
    },
    {
      title: "الأقسام",
      links: [
        { label: "سيارات", href: "/ads?category=cars" },
        { label: "عقارات", href: "/ads?category=real-estate" },
        { label: "موبايلات وتابلت", href: "/ads?category=mobiles" },
        { label: "وظائف", href: "/ads?category=jobs" },
      ],
    },
    {
      title: "حسابي",
      links: [
        { label: "تسجيل الدخول", href: "/login" },
        { label: "إنشاء حساب", href: "/register" },
        { label: "إعلاناتي", href: "/dashboard" },
        { label: "المفضلة", href: "/favorites" },
      ],
    },
  ];

  return (
    <footer className="mt-16 border-t border-line bg-card pb-20 md:pb-0">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-5">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          {/* الهوية + التواصل */}
          <div>
            <Link href="/" className="inline-flex items-center gap-1">
              <span className="font-display text-[28px] font-bold leading-none text-wine">أوكليكس</span>
              <span className="mt-3 h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
            </Link>

            <p className="mt-3 max-w-xs text-[12px] leading-6 text-muted">
              منصة إعلانات مبوبة تساعدك تبيع وتشتري أي حاجة، من موبايل لحد عربية، ومن غير وسيط.
            </p>

            <div className="mt-4 space-y-1.5 text-[12px] text-muted">
              <a href={`tel:${SITE_PHONE}`} dir="ltr" className="block font-semibold text-ink/75 transition hover:text-wine">
                +20 101 310 3189
              </a>
              <a href={`mailto:${SITE_EMAIL}`} dir="ltr" className="block transition hover:text-wine">
                {SITE_EMAIL}
              </a>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <a
                href={`https://wa.me/${SITE_PHONE.slice(1)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="واتساب"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink/55 transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1-1.4-.5-3-1.7-4.1-3.2-.7-.9-1.2-2-1.2-2.9 0-.6.3-1.4.7-1.8.2-.2.4-.3.6-.3h.5c.2 0 .3.1.4.3l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.1-.1.2 0 .4.4.7 1.4 1.7 2.3 2.1.2.1.3.1.4 0l.5-.5c.1-.1.3-.2.5-.1l1.6.7c.2.1.3.2.3.4 0 .2 0 .8-.3 1.2Z" />
                </svg>
              </a>
              <a
                href={`tel:${SITE_PHONE}`}
                aria-label="اتصال"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink/55 transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4" aria-hidden>
                  <path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5L16 12l4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/80">
                {column.title}
              </h3>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <Link href={link.href} className="text-[12px] text-muted transition-colors hover:text-wine">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] text-muted sm:flex-row sm:px-5">
          <p>© {new Date().getFullYear()} أوكليكس — كل الحقوق محفوظة.</p>
          <p className="flex items-center gap-1">
            صُنع في مصر
            <span className="h-1 w-1 rounded-full bg-gold" aria-hidden />
            إعلانات مبوبة مجانية
          </p>
        </div>
      </div>
    </footer>
  );
}
