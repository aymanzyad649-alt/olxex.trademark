import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatNumber, parseImages } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import HeroCarousel from "@/components/HeroCarousel";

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

export default async function HomePage() {
  // التصنيفات مع عدد الإعلانات + أحدث الإعلانات، كله في نفس الوقت.
  const [categories, latestAds] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { ads: true } } },
    }),
    prisma.ad.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { category: true },
    }),
  ]);

  return (
    <div>
      {/* ===== الغلاف ===== */}
      <section className="mx-auto max-w-[1240px] px-5">
        <div className="rise-in grid items-center gap-8 border-b border-line py-10 md:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] md:gap-10 lg:gap-12 lg:py-16">
          {/* الكلام */}
          <div>
            <h1 className="font-display text-[44px] font-bold leading-[1.22] sm:text-[62px]">
              بيع واشتري
              <br />
              اللي{" "}
              <span className="relative inline-block text-wine">
                يليق بيك
                <span className="absolute -bottom-1 left-0 right-0 h-[3px] bg-gold" aria-hidden />
              </span>
            </h1>

            <p className="mt-6 max-w-md text-[13.5px] leading-8 text-muted">
              منصة إعلانات مختارة بعناية: سيارات، عقارات، موبايلات، أثاث وأكتر.
              اعرض حاجتك مجانًا ووصل لمشترين جادين من غير وسطاء.
            </p>

            {/* الأزرار */}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                href="/ads"
                className="rounded-full border border-wine bg-wine px-7 py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark"
              >
                تصفّح الإعلانات
              </Link>
              <Link
                href="/ads/new"
                className="text-[13px] font-bold text-wine underline decoration-gold decoration-2 underline-offset-8 transition hover:text-wine-dark"
              >
                أضف إعلانك مجانًا
              </Link>
            </div>

          </div>

          <HeroCarousel
            slides={latestAds.filter((ad) => parseImages(ad.images).length > 0).slice(0, 3)}
          />
        </div>
      </section>

      {/* ===== فهرس الأقسام ===== */}
      <section className="mx-auto max-w-[1240px] px-5 py-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">فهرس الأقسام</h2>
          </div>
          <Link href="/ads" className="text-[11px] text-muted underline decoration-gold underline-offset-4 transition hover:text-wine">
            عرض كل الأقسام
          </Link>
        </div>

        <div className="mt-6 grid border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/ads?category=${category.slug}`}
              className="group flex items-center gap-4 border-b border-line py-4 pl-3 lg:pl-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[19px] font-bold leading-7 transition group-hover:text-wine">
                  {category.name}
                </span>
                <span className="block text-[10px] text-muted">{formatNumber(category._count.ads)} إعلان</span>
              </span>

              <span className="text-wine transition duration-300 group-hover:-translate-x-1" aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden>
                  <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== بانر عنابي ===== */}
      <section className="mx-auto max-w-[1240px] px-5">
        <div className="relative overflow-hidden rounded-3xl bg-wine px-7 py-10 text-white sm:px-12 sm:py-12">
          <span className="inner-frame" aria-hidden />

          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                عندك حاجة تستحق تتباع؟
              </h2>
              <p className="mt-2 max-w-md text-[12.5px] leading-6 text-white/60">
                صوّرها، اكتب سعرها، وانشرها في دقيقة — الباقي علينا.
              </p>
            </div>

            <Link
              href="/ads/new"
              className="shrink-0 rounded-full border border-gold bg-gold px-6 py-3 text-[12.5px] font-bold text-deep transition hover:bg-[#c9a45f]"
            >
              ابدأ البيع الآن
            </Link>
          </div>
        </div>
      </section>

      {/* ===== أحدث الإعلانات ===== */}
      <section className="mx-auto max-w-[1240px] px-5 py-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">أحدث الإعلانات</h2>
          </div>
          <Link href="/ads" className="text-[11px] text-muted underline decoration-gold underline-offset-4 transition hover:text-wine">
            كل الإعلانات
          </Link>
        </div>

        {latestAds.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-line bg-card px-6 py-16 text-center">
            <p className="font-display text-2xl font-bold">لسه مفيش إعلانات هنا</p>
            <p className="mt-1 text-sm text-muted">كن أول واحد ينشر إعلان على المنصة.</p>
            <Link href="/ads/new" className="mt-6 inline-block rounded-full bg-wine px-6 py-2.5 text-sm font-bold text-white">
              أضف إعلانك
            </Link>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
            {latestAds.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
