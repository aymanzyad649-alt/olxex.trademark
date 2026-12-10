import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstLetter } from "@/lib/utils";
import SearchBar from "./SearchBar";
import CitySelector from "./CitySelector";
import CategoryNav from "./CategoryNav";
import MobileMenu from "./MobileMenu";
import LogoutButton from "./LogoutButton";
import ScrollShadow from "./ScrollShadow";
import ThemeToggle from "./ThemeToggle";

// هيدر بنمط دوبيزل: سطر رئيسي (لوجو + مكان + بحث + بيع + حساب)
// وتحته شريط أقسام، وبيفضل ثابت فوق مع ظل خفيف عند السكرول.
export default async function Header() {
  const [session, categories] = await Promise.all([
    auth(),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const user = session?.user;

  return (
    <header
      data-site-header
      className="sticky top-0 z-50 border-b border-line bg-card/95 backdrop-blur-md transition-shadow duration-200"
    >
      <ScrollShadow />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
        <div className="flex h-16 items-center gap-2 sm:gap-3">
          <MobileMenu categories={categories} userName={user?.name} />

          <Link
            href="/"
            aria-label="أوكليكس — الرئيسية"
            className="group flex shrink-0 items-center gap-1"
          >
            <span className="font-display text-[26px] font-bold leading-none text-wine transition-colors group-hover:text-wine-dark">
              أوكليكس
            </span>
            <span className="mt-3 h-1.5 w-1.5 rounded-full bg-gold transition-transform group-hover:scale-125" aria-hidden />
          </Link>

          <div className="hidden md:block">
            <Suspense fallback={<div className="h-11 w-32 rounded-full border border-line bg-card" />}>
              <CitySelector />
            </Suspense>
          </div>

          <div className="hidden min-w-0 flex-1 md:block">
            <SearchBar categories={categories} />
          </div>

          <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/favorites"
              aria-label="المفضلة"
              className="hidden h-10 w-10 place-items-center rounded-lg border border-line bg-card text-ink/60 transition hover:border-wine/50 hover:text-wine sm:grid"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-[18px] w-[18px]" aria-hidden>
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />
              </svg>
            </Link>

            {user ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href="/dashboard"
                  title={user.name ?? "حسابي"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-wine text-[13px] font-bold text-white transition hover:bg-wine-dark"
                >
                  {firstLetter(user.name)}
                </Link>
                <LogoutButton />
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-lg px-3 text-[12.5px] font-bold text-ink/70 transition hover:text-wine sm:flex"
              >
                دخول
              </Link>
            )}

            <Link
              href="/ads/new"
              className="btn btn-primary h-10 gap-1.5 px-3.5 text-[12.5px] sm:px-4"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-4 w-4" aria-hidden>
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              <span className="hidden xs:inline sm:inline">أضف إعلان</span>
            </Link>
          </div>
        </div>

        {/* البحث على الموبايل بياخد سطر لوحده */}
        <div className="pb-3 md:hidden">
          <Suspense fallback={<div className="h-11 w-full rounded-full border border-line bg-card" />}>
            <SearchBar categories={categories} />
          </Suspense>
        </div>
      </div>

      <div className="hidden border-t border-line/60 md:block">
        <Suspense fallback={<div className="h-11" />}>
          <CategoryNav categories={categories} />
        </Suspense>
      </div>
    </header>
  );
}
