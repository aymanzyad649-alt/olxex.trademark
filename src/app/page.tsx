import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import AdRail from "@/components/AdRail";
import CategoryIcon from "@/components/CategoryIcon";
import HomeBanner from "@/components/HomeBanner";

// الرئيسية بتقرأ من الداتابيز مباشرة، فخلّيناها dynamic عشان الإعلانات
// الجديدة تظهر فورًا بدل ما تتخزن نسخة ثابتة وقت البناء.
export const dynamic = "force-dynamic";

// ميتا الرئيسية: عنوان ووصف بيشرحوا المنصة وكلمات مفتاحية للبحث.
export const metadata = {
  ...buildMetadata({
    title: "بيع واشتري اللي يليق بيك",
    description:
      "أوكليكس منصة إعلانات مبوبة عربية: انشر إعلانك مجانًا ووصل لمشترين جادين في السيارات والعقارات والموبايلات والأثاث وأكتر.",
    path: "/",
    keywords: ["سوق إعلانات", "إعلانات مجانية", "مصر", "بيع", "شراء"],
  }),
  // الرئيسية في نفس مجلد الـ layout فمش بياخد قالب العنوان، فبنكتبه كامل.
  title: { absolute: "أوكليكس | بيع واشتري اللي يليق بيك" },
};

// ترتيب الأقسام الرئيسي زي دوبيزل مصر: سيارات وعقارات وموبايلات في الأول.
const CATEGORY_ORDER = [
  "cars",
  "real-estate",
  "mobiles",
  "electronics",
  "furniture",
  "appliances",
  "fashion",
  "sports",
  "jobs",
  "services",
  "animals",
  "kids",
];

const POPULAR_CITIES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "التجمع الخامس",
  "مدينة نصر",
  "المعادي",
  "6 أكتوبر",
  "الشيخ زايد",
  "المنصورة",
  "طنطا",
];

// أشهر عمليات البحث زي شريط «عمليات البحث الشائعة» عند دوبيزل.
// كل واحدة رابط بحث جاهز بدل ما المستخدم يكتب من الصفر.
const POPULAR_SEARCHES = [
  { label: "آيفون", q: "آيفون" },
  { label: "تويوتا", q: "تويوتا" },
  { label: "شقة للإيجار", q: "شقة للإيجار" },
  { label: "لابتوب", q: "لابتوب" },
  { label: "غسالة أطباق", q: "غسالة" },
  { label: "كنبة", q: "كنبة" },
  { label: "بلايستيشن 5", q: "بلايستيشن" },
  { label: "دراجة", q: "دراجة" },
  { label: "موبايل سامسونج", q: "سامسونج" },
  { label: "تكييف", q: "تكييف" },
];

export default async function HomePage() {
  const [session, categories, latestAds, totalAds] = await Promise.all([
    auth(),
    prisma.category.findMany({
      include: {
        _count: { select: { ads: true } },
        ads: {
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { category: true },
        },
      },
    }),
    prisma.ad.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { category: true },
    }),
    prisma.ad.count(),
  ]);

  const favoriteRows = session?.user?.id
    ? await prisma.favorite.findMany({
        where: { userId: session.user.id },
        select: { adId: true },
      })
    : [];
  const favoriteIds = favoriteRows.map((row) => row.adId);
  const favoriteSet = new Set(favoriteIds);

  const orderedCategories = [...categories].sort((a, b) => {
    const idxA = CATEGORY_ORDER.indexOf(a.slug);
    const idxB = CATEGORY_ORDER.indexOf(b.slug);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name, "ar");
  });

  // بنعرض صفوف أفقية للأقسام اللي فيها إعلانات زي دوبيزل (بحد أقصى 6 أقسام).
  const categoryRails = orderedCategories
    .filter((category) => category.ads.length > 0)
    .slice(0, 6);

  return (
    <div>
      {/* ===== البانر الرئيسي ===== */}
      <HomeBanner totalAds={totalAds} categories={orderedCategories} />

      {/* ===== عمليات البحث الشائعة ===== */}
      <section className="mx-auto max-w-[1240px] px-4 pt-5 sm:px-5">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className="h-4 w-4 text-wine" aria-hidden>
            <path d="M13 2 4 14h6l-1 8 9-12h-6z" strokeLinejoin="round" />
          </svg>
          <h2 className="text-[12.5px] font-bold text-ink/75">عمليات البحث الشائعة</h2>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {POPULAR_SEARCHES.map((term) => (
            <Link
              key={term.label}
              href={`/ads?q=${encodeURIComponent(term.q)}`}
              className="rounded-full border border-line bg-card px-3.5 py-1.5 text-[12px] font-semibold text-ink/80 transition duration-200 hover:-translate-y-0.5 hover:border-wine/50 hover:text-wine hover:shadow-sm"
            >
              {term.label}
            </Link>
          ))}
        </div>
      </section>

      {/* ===== جميع الأقسام بأيقونات (نمط دوبيزل) ===== */}
      <section className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink sm:text-[28px]">
            جميع الأقسام
          </h2>
          <Link
            href="/ads"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-wine transition hover:text-wine-dark"
          >
            عرض الكل
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5" aria-hidden>
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {orderedCategories.map((category) => (
            <Link
              key={category.id}
              href={`/ads?category=${category.slug}`}
              className="group flex flex-col items-center rounded-xl border border-line bg-card px-2.5 py-4 text-center transition hover:border-wine/40 hover:shadow-sm"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full border border-line/70 bg-sand text-wine transition duration-200 group-hover:border-wine group-hover:bg-wine group-hover:text-white">
                <CategoryIcon slug={category.slug} className="h-6 w-6" />
              </span>

              <span className="mt-2.5 line-clamp-1 text-[13px] font-bold text-ink transition group-hover:text-wine">
                {category.name}
              </span>

              <span className="mt-0.5 text-[11px] text-muted">
                {formatNumber(category._count.ads)} إعلان
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== صفوف الإعلانات حسب القسم (سيارات، عقارات، موبايلات...) ===== */}
      {categoryRails.map((category) => (
        <AdRail
          key={category.id}
          title={category.name}
          slug={category.slug}
          ads={category.ads}
          favoriteIds={favoriteIds}
        />
      ))}

      {/* ===== أحدث الإعلانات ===== */}
      <section className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink sm:text-[28px]">
              أحدث الإعلانات
            </h2>
            <p className="mt-0.5 text-[12px] text-muted">
              إعلانات مضافة حديثًا من البائعين في كل المحافظات
            </p>
          </div>

          <Link
            href="/ads"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-wine transition hover:text-wine-dark"
          >
            كل الإعلانات
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5" aria-hidden>
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        {latestAds.length === 0 ? (
          <div className="mt-5 rounded-xl border border-line bg-card px-6 py-16 text-center">
            <p className="font-display text-2xl font-bold">لسه مفيش إعلانات هنا</p>
            <p className="mt-1 text-sm text-muted">كن أول واحد ينشر إعلان على المنصة.</p>
            <Link href="/ads/new" className="btn btn-primary mt-6 px-6 py-2.5 text-sm">
              أضف إعلانك
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {latestAds.map((ad, index) => (
              <AdCard
                key={ad.id}
                ad={ad}
                favorited={favoriteSet.has(ad.id)}
                priority={index < 4}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===== تصفّح حسب المدينة ===== */}
      <section className="mx-auto max-w-[1240px] px-4 py-4 sm:px-5">
        <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              تصفّح حسب المدينة
            </h2>
            <Link href="/ads" className="text-[12px] font-bold text-wine hover:underline">
              كل المدن والمحافظات
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {POPULAR_CITIES.map((city) => (
              <Link
                key={city}
                href={`/ads?city=${encodeURIComponent(city)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/60 px-3.5 py-1.5 text-[12px] font-semibold text-ink/80 transition hover:border-wine/50 hover:bg-gold-soft/40 hover:text-wine"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3.5 w-3.5 text-wine" aria-hidden>
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {city}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ===== بانر البيع ===== */}
      <section className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-5">
        <div className="relative overflow-hidden rounded-xl border border-wine-dark/20 bg-gradient-to-l from-wine via-wine-dark to-deep px-6 py-8 text-white sm:px-10 sm:py-10">
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                عندك حاجة تستحق تتباع؟
              </h2>
              <p className="mt-1.5 max-w-lg text-[13px] leading-6 text-white/75">
                صوّرها، اكتب سعرها، وانشرها في دقيقة — وصل لآلاف المشترين الجادين في مصر.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-gold-soft">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
                  إعلانات مجانية 100%
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
                  تواصل مباشر بدون وسطاء
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
                  تغطية لكل محافظات مصر
                </span>
              </div>
            </div>

            <Link
              href="/ads/new"
              className="shrink-0 rounded-lg border border-gold bg-gold px-6 py-3 text-[13px] font-bold text-deep transition hover:bg-[#c99e54]"
            >
              + ابدأ البيع الآن
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
