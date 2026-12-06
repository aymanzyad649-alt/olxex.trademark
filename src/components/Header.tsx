import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstLetter } from "@/lib/utils";
import SearchBar from "./SearchBar";
import LogoutButton from "./LogoutButton";

// الهيدر بشكل مجلة: شريط علوي رفيع، اسم الموقع بخط سيرِف كبير،
// بحث مربّع، وتحته شريط أقسام بخطوط ذهبية رفيعة.
export default async function Header() {
  // بنجيب الجلسة والأقسام في نفس الوقت عشان الصفحة تفتح أسرع.
  const [session, categories] = await Promise.all([
    auth(),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const user = session?.user;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur">
      {/* شريط علوي رفيع زي المجلات */}
      <div className="hidden border-b border-line/70 sm:block">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-2 text-[11.5px] text-muted">
          <p className="flex items-center gap-2 font-semibold">
            <span className="h-1 w-1 rounded-full bg-gold" aria-hidden />
            الرياض · نشر الإعلانات مجانًا
          </p>
          <div className="flex items-center gap-4 font-bold">
            <Link href="/ads" className="transition hover:text-wine">الإعلانات</Link>
            <Link href="/dashboard" className="transition hover:text-wine">حسابي</Link>
            <span className="text-line" aria-hidden>|</span>
            <span className="tracking-[0.22em] text-gold" dir="ltr">EST. 2026</span>
          </div>
        </div>
      </div>

      {/* اسم الموقع + البحث + الأدوات */}
      <div className="mx-auto max-w-[1240px] px-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
          <Link href="/" aria-label="أوكليكس - الرئيسية" className="group flex shrink-0 flex-col leading-none">
            <span className="font-display text-[30px] font-bold text-wine transition group-hover:text-wine-dark">
              أوكليكس
            </span>
            <span className="mt-1 text-[8.5px] font-semibold tracking-[0.32em] text-gold" dir="ltr">
              MARKETPLACE
            </span>
          </Link>

          <span className="hidden h-10 w-px bg-line lg:block" aria-hidden />

          {/* المدينة الحالية (ثابتة في النسخة التجريبية) */}
          <Link
            href="/ads?city=%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6"
            className="hidden items-center gap-1.5 text-[12.5px] font-bold text-ink/60 transition hover:text-wine lg:flex"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4" aria-hidden>
              <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            الرياض
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3 w-3" aria-hidden>
              <path d="m7 10 5 5 5-5" strokeLinecap="round" />
            </svg>
          </Link>

          {/* البحث: على الموبايل بينزل سطر لوحده */}
          <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
            <SearchBar categories={categories} />
          </div>

          {/* أدوات المستخدم */}
          <nav className="flex items-center gap-2">
            <Link
              href="/favorites"
              aria-label="المفضلة"
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink/50 transition hover:border-wine hover:text-wine"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4" aria-hidden>
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />
              </svg>
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  title={user.name ?? "حسابي"}
                  className="grid h-9 w-9 place-items-center rounded-full bg-wine font-display text-base font-bold text-white transition hover:bg-wine-dark"
                >
                  {firstLetter(user.name)}
                </Link>
                <LogoutButton />
              </div>
            ) : (
              <Link
                href="/login"
                className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-[12.5px] font-bold text-ink/60 transition hover:border-wine hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4" aria-hidden>
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0" strokeLinecap="round" />
                </svg>
                دخول
              </Link>
            )}

            <Link
              href="/ads/new"
              className="flex h-9 items-center gap-1.5 rounded-full bg-wine px-3.5 text-[12.5px] font-bold text-white transition hover:bg-wine-dark sm:px-4"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4" aria-hidden>
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">أضف إعلان</span>
              <span className="sm:hidden">أضف</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* شريط الأقسام — نص فقط بخطوط ذهبية، زي فهرس المجلة */}
      <div className="border-t border-line/70">
        <div className="no-scrollbar fade-x mx-auto flex max-w-[1240px] items-center overflow-x-auto px-5">
          <Link
            href="/ads"
            className="shrink-0 border-b-2 border-wine px-3.5 py-3 pt-3.5 text-[13.5px] font-bold text-wine"
          >
            كل الإعلانات
          </Link>

          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/ads?category=${category.slug}`}
              className="shrink-0 border-b-2 border-transparent px-3.5 py-3 pt-3.5 text-[13.5px] font-bold text-ink/60 transition hover:border-gold hover:text-wine"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
