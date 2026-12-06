import Link from "next/link";
import { ads, categories } from "@/lib/data";
import { formatPrice, parseImages } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import CategoryIcon from "@/components/CategoryIcon";
import SmartImage from "@/components/SmartImage";
import SwordHover from "@/components/SwordHover";

// ميتا الرئيسية: عنوان ووصف بيشرحوا المنصة وكلمات مفتاحية للبحث.
export const metadata = {
  ...buildMetadata({
    title: "بيع واشتري اللي يليق بيك",
    description:
      "تصفّح إعلانات أوكليكس التجريبية في السيارات والعقارات والموبايلات والأثاث وأقسام متنوعة.",
    path: "/",
    keywords: ["سوق إعلانات", "إعلانات مجانية", "الرياض", "بيع", "شراء"],
  }),
  // الرئيسية في نفس مجلد الـ layout فمش بياخد قالب العنوان، فبنكتبه كامل.
  title: { absolute: "أوكليكس | بيع واشتري اللي يليق بيك" },
};

export default function HomePage() {
  const latestAds = [...ads]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 8);
  const totalAds = ads.length;

  // إعلان الغلاف + إعلان فرعي للكولاج.
  const cover = latestAds[0];
  const secondary = latestAds[1];
  const coverImage = cover ? parseImages(cover.images)[0] : "";
  const secondaryImage = secondary ? parseImages(secondary.images)[0] : "";

  return (
    <div>
      <div className="mx-auto mt-5 max-w-[1240px] px-5">
        <p className="rounded-xl border border-gold/40 bg-gold-soft/40 px-4 py-3 text-center text-[12px] leading-6 text-ink/70">
          نسخة عرض تجريبية ببيانات ثابتة — التصفح متاح، لكن إنشاء الحسابات ونشر الإعلانات غير مفعّلين.
        </p>
      </div>

      {/* ===== الغلاف ===== */}
      <section className="mx-auto max-w-[1240px] px-5">
        <div className="rise-in grid items-center gap-12 border-b border-line py-10 lg:grid-cols-[1.02fr_0.98fr] lg:py-16">
          {/* الكلام */}
          <div>
            <p className="flex items-center gap-3 text-[10.5px] font-bold text-wine">
              <span className="h-px w-10 bg-gold" aria-hidden />
              سوق الإعلانات المبوبة
            </p>

            <h1 className="mt-5 font-display text-[44px] font-bold leading-[1.22] sm:text-[62px]">
              بيع واشتري
              <br />
              اللي{" "}
              <span className="relative inline-block text-wine">
                يليق بيك
                <span className="absolute -bottom-1 left-0 right-0 h-[3px] bg-gold" aria-hidden />
              </span>
            </h1>

            <p className="mt-6 max-w-md text-[13.5px] leading-8 text-muted">
              تصفّح إعلانات تجريبية في السيارات والعقارات والموبايلات والأثاث وأقسام متنوعة.
              ابحث حسب المدينة والسعر والقسم.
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
                href="/ads"
                className="text-[13px] font-bold text-wine underline decoration-gold decoration-2 underline-offset-8 transition hover:text-wine-dark"
              >
                استكشف الأقسام
              </Link>
            </div>

            {/* أرقام سريعة بخطوط فاصلة */}
            <div className="mt-10 flex divide-x divide-x-reverse divide-line border-y border-line">
              <div className="flex-1 py-3.5 pl-4">
                <p className="font-display text-2xl font-bold leading-none">{totalAds}</p>
                <p className="mt-1.5 text-[10px] text-muted">إعلان تجريبي</p>
              </div>
              <div className="flex-1 py-3.5 pr-4">
                <p className="font-display text-2xl font-bold leading-none">{categories.length}</p>
                <p className="mt-1.5 text-[10px] text-muted">قسم متنوع</p>
              </div>
              <div className="flex-1 py-3.5 pr-4">
                <p className="font-display text-2xl font-bold leading-none">24/7</p>
                <p className="mt-1.5 text-[10px] text-muted">تصفح في أي وقت</p>
              </div>
            </div>
          </div>

          {/* غلاف المجلة: صورة رئيسية بإطار + صورة صغيرة متداخلة */}
          <div className="relative mx-auto w-full max-w-[470px] lg:mx-0">
            {cover ? (
              <div className="blade-card rounded-3xl border border-line bg-card p-3">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand">
                  <SmartImage
                    key={coverImage}
                    src={coverImage}
                    alt={cover.title}
                    eager
                    className="object-cover"
                  />
                  <SwordHover />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[8.5px] font-bold tracking-[0.28em] text-gold" dir="ltr">
                    COVER STORY
                  </span>
                  <span className="font-display text-sm text-muted">01 / 03</span>
                </div>

                <p className="mt-2 line-clamp-1 font-display text-xl font-bold leading-8">
                  {cover.title}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {formatPrice(cover.price)} · {cover.city}
                </p>
              </div>
            ) : (
              <div className="grid aspect-[4/3] place-items-center rounded-3xl border border-line bg-card font-display text-lg text-muted">
                لسه مفيش إعلانات
              </div>
            )}

            {/* الغلاف الفرعي */}
            {secondary && (
              <div className="blade-card absolute -bottom-8 -left-4 hidden w-44 rounded-2xl border border-line bg-card p-2 shadow-[0_25px_50px_-35px_rgba(33,27,20,0.7)] sm:block">
                <div className="relative aspect-square overflow-hidden rounded-xl bg-sand">
                  {secondaryImage ? (
                    <SmartImage
                      key={secondaryImage}
                      src={secondaryImage}
                      alt={secondary.title}
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-wine/25">
                      <CategoryIcon slug={secondary.category?.slug ?? ""} className="h-8 w-8" />
                    </div>
                  )}
                  <SwordHover />
                </div>
                <p className="mt-2 line-clamp-1 text-[10px] text-ink/70">{secondary.title}</p>
                <p className="font-display text-sm font-bold text-wine">{formatPrice(secondary.price)}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== فهرس الأقسام ===== */}
      <section className="mx-auto max-w-[1240px] px-5 py-12">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[8.5px] font-bold tracking-[0.32em] text-gold" dir="ltr">
              INDEX
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold sm:text-4xl">فهرس الأقسام</h2>
          </div>
          <Link href="/ads" className="text-[11px] text-muted underline decoration-gold underline-offset-4 transition hover:text-wine">
            عرض كل الأقسام
          </Link>
        </div>

        <div className="mt-6 grid border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/ads?category=${category.slug}`}
              className="group flex items-center gap-4 border-b border-line py-4 pl-3 lg:pl-5"
            >
              <span className="font-display text-[13px] font-bold text-gold" dir="ltr">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[19px] font-bold leading-7 transition group-hover:text-wine">
                  {category.name}
                </span>
                <span className="block text-[10px] text-muted">
                  {ads.filter((ad) => ad.category.id === category.id).length} إعلان
                </span>
              </span>

              <span className="text-gold transition duration-300 group-hover:-translate-x-1" aria-hidden>
                ←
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
              <p className="text-[8.5px] font-bold tracking-[0.32em] text-gold-soft" dir="ltr">
                EXPLORE
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                بتدور على حاجة مميزة؟
              </h2>
              <p className="mt-2 max-w-md text-[12.5px] leading-6 text-white/60">
                تصفّح الإعلانات التجريبية وابحث حسب القسم والمدينة والسعر.
              </p>
            </div>

            <Link
              href="/ads"
              className="shrink-0 rounded-full border border-gold bg-gold px-6 py-3 text-[12.5px] font-bold text-deep transition hover:bg-[#c9a45f]"
            >
              تصفّح الإعلانات
            </Link>
          </div>
        </div>
      </section>

      {/* ===== أحدث الإعلانات ===== */}
      <section className="mx-auto max-w-[1240px] px-5 py-12">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[8.5px] font-bold tracking-[0.32em] text-gold" dir="ltr">
              NEW ARRIVALS
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold sm:text-4xl">أحدث الإعلانات</h2>
          </div>
          <Link href="/ads" className="text-[11px] text-muted underline decoration-gold underline-offset-4 transition hover:text-wine">
            كل الإعلانات
          </Link>
        </div>

        {latestAds.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-line bg-card px-6 py-16 text-center">
            <p className="font-display text-2xl font-bold">لسه مفيش إعلانات هنا</p>
            <p className="mt-1 text-sm text-muted">لا توجد إعلانات تجريبية حاليًا.</p>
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
