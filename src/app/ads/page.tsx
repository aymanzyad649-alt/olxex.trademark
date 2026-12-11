import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CITY_GROUPS } from "@/lib/constants";
import { formatNumber } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import CollapsibleFilters from "@/components/CollapsibleFilters";
import FilterForm from "@/components/FilterForm";
import SortSelect from "@/components/SortSelect";

// صفحة النتائج بتعتمد على فلتر البحث في الـ URL، فبتتولد عند كل طلب.
export const dynamic = "force-dynamic";

// ميتا صفحة الإعلانات: بحث وفلترة في كل الأقسام.
export const metadata: Metadata = buildMetadata({
  title: "كل الإعلانات",
  description:
    "تصفّح وابحث وفلتر كل الإعلانات المتاحة على أوكليكس: سيارات، عقارات، موبايلات، أثاث ووظائف في كل المدن.",
  path: "/ads",
  keywords: ["كل الإعلانات", "بحث", "فلترة", "إعلانات مستعملة"],
});

// searchParams في Next 16 بتبقى Promise.
type SearchParams = Promise<{
  q?: string | string[];
  category?: string | string[];
  city?: string | string[];
  min?: string | string[];
  max?: string | string[];
  sort?: string | string[];
}>;

// باراميتر الـ URL ممكن ييجي أكتر من مرة (مصفوفة)، فبنجيب قيمة واحدة.
function single(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

// ستايل الفلاتر بنمط دوبيزل: حقول واضحة بإطار خفيف وخلفية فاتحة.
const inputClass =
  "w-full rounded-lg border border-line bg-paper/50 px-3 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:bg-card focus:outline-none";
const labelClass = "mb-1.5 block text-[11px] font-bold text-ink/75";

export default async function AdsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const q = single(params.q).trim();
  const categorySlug = single(params.category);
  const city = single(params.city);
  const minPrice = single(params.min);
  const maxPrice = single(params.max);
  const sort = single(params.sort) || "newest";

  // ===== بناء شرط البحث =====
  const where: Prisma.AdWhereInput = {};

  // الكلمة المفتاحية بتدوّر في العنوان والوصف.
  if (q) {
    where.OR = [{ title: { contains: q } }, { description: { contains: q } }];
  }

  if (categorySlug) where.category = { slug: categorySlug };
  if (city) where.city = city;

  // فلتر السعر بس لو المستخدم كتب رقم فعلاً.
  const priceFilter: { gte?: number; lte?: number } = {};
  if (minPrice && !Number.isNaN(Number(minPrice))) priceFilter.gte = Number(minPrice);
  if (maxPrice && !Number.isNaN(Number(maxPrice))) priceFilter.lte = Number(maxPrice);
  if (Object.keys(priceFilter).length > 0) where.price = priceFilter;

  // الترتيب حسب اختيار المستخدم.
  let orderBy: Prisma.AdOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "cheapest") orderBy = { price: "asc" };
  if (sort === "expensive") orderBy = { price: "desc" };

  const [session, categories, ads] = await Promise.all([
    auth(),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { ads: true } } },
    }),
    prisma.ad.findMany({ where, orderBy, take: 40, include: { category: true } }),
  ]);

  const favoriteRows = session?.user?.id
    ? await prisma.favorite.findMany({
        where: { userId: session.user.id },
        select: { adId: true },
      })
    : [];
  const favoriteSet = new Set(favoriteRows.map((row) => row.adId));

  // اسم القسم الحالي بنستخدمه في العنوان لو فلتر قسم مختار.
  const activeCategory = categories.find((category) => category.slug === categorySlug);

  // الفلاتر النشطة بتظهر كـ chips قابلة للإزالة أو مسح الكل.
  const activeFilters = [
    q && `بحث: ${q}`,
    activeCategory && `القسم: ${activeCategory.name}`,
    city && `المدينة: ${city}`,
    (minPrice || maxPrice) && `السعر: ${minPrice || 0} - ${maxPrice || "∞"}`,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-5 sm:py-8">
      {/* مسار التنقل */}
      <div className="flex items-center gap-2 text-[11.5px] text-muted">
        <Link href="/" className="transition hover:text-wine">الرئيسية</Link>
        <span className="text-gold">/</span>
        <span className="font-semibold text-ink/75">{activeCategory ? activeCategory.name : "كل الإعلانات"}</span>
      </div>

      {/* عنوان الصفحة */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            {activeCategory ? activeCategory.name : "كل الإعلانات"}{" "}
            <span className="font-sans text-sm font-semibold text-muted">
              ({formatNumber(ads.length)} إعلان)
            </span>
          </h1>
        </div>

        <Link
          href="/ads/new"
          className="btn btn-primary px-4 py-2.5 text-[12.5px]"
        >
          + أضف إعلان
        </Link>
      </div>

      {/* الفلاتر النشطة كشرائح سريعة */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <span
              key={filter}
              className="rounded-full border border-line bg-card px-3 py-1 text-[11.5px] font-semibold text-ink/80"
            >
              {filter}
            </span>
          ))}
          <Link
            href="/ads"
            className="rounded-full border border-wine/30 bg-wine/5 px-3 py-1 text-[11.5px] font-bold text-wine transition hover:bg-wine hover:text-white"
          >
            مسح الكل
          </Link>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* ===== الفلاتر على الجانب ===== */}
        <aside className="w-full lg:sticky lg:top-[176px] lg:w-[270px] lg:shrink-0">
          <CollapsibleFilters>
            <FilterForm>
              <div className="mt-3 rounded-xl border border-line bg-card p-4 lg:mt-0">
                <div className="mb-4 hidden items-center justify-between border-b border-line pb-3 lg:flex">
                  <span className="text-[14px] font-bold text-ink">تصفية النتائج</span>
                  {activeFilters.length > 0 && (
                    <Link href="/ads" className="text-[11px] font-bold text-wine hover:underline">
                      إعادة ضبط
                    </Link>
                  )}
                </div>

                <div className="space-y-5">
                  <div>
                    <label className={labelClass}>كلمة البحث</label>
                    <input type="text" name="q" defaultValue={q} placeholder="مثلًا: آيفون، تويوتا..." className={inputClass} />
                  </div>

                  {/* الفئات كقائمة بأعداد الإعلانات زي دوبيزل */}
                  <div>
                    <p className={`${labelClass} border-t border-line pt-4`}>الفئات</p>

                    <div className="max-h-64 space-y-0.5 overflow-y-auto pe-1">
                      <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-[12.5px] transition hover:bg-sand/60">
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="category"
                            value=""
                            defaultChecked={!categorySlug}
                            className="h-3.5 w-3.5 accent-wine"
                          />
                          <span className="font-semibold text-ink/85">كل الأقسام</span>
                        </span>
                      </label>

                      {categories.map((category) => (
                        <label
                          key={category.id}
                          className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-[12.5px] transition hover:bg-sand/60"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="category"
                              value={category.slug}
                              defaultChecked={categorySlug === category.slug}
                              className="h-3.5 w-3.5 accent-wine"
                            />
                            <span className="text-ink/80">{category.name}</span>
                          </span>
                          <span className="text-[11px] text-muted">
                            {formatNumber(category._count.ads)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-line pt-4">
                    <label className={labelClass}>المدينة</label>
                    <select name="city" defaultValue={city} className={inputClass}>
                      <option value="">كل المدن</option>
                      {CITY_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.cities.map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div className="border-t border-line pt-4">
                    <label className={labelClass}>السعر (جنيه)</label>
                    <div className="flex gap-2">
                      <input type="number" name="min" defaultValue={minPrice} placeholder="من" min={0} className={inputClass} />
                      <input type="number" name="max" defaultValue={maxPrice} placeholder="إلى" min={0} className={inputClass} />
                    </div>
                  </div>

                  {/* نحافظ على ترتيب النتائج الحالي لما نطبّق الفلاتر */}
                  <input type="hidden" name="sort" value={sort} />

                  <button
                    type="submit"
                    className="btn btn-primary w-full py-2.5 text-[13px]"
                  >
                    عرض النتائج
                  </button>
                </div>
              </div>
            </FilterForm>
          </CollapsibleFilters>
        </aside>

        {/* ===== النتائج ===== */}
        <section className="min-w-0 flex-1">
          {/* شريط النتائج: العدد + الترتيب زي رأس قائمة دوبيزل */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-muted">
              تم العثور على{" "}
              <span className="font-bold text-ink">{formatNumber(ads.length)}</span>{" "}
              إعلان
            </p>

            <Suspense fallback={<div className="h-9 w-40 rounded-lg border border-line bg-card" />}>
              <SortSelect value={sort} />
            </Suspense>
          </div>

          {ads.length === 0 ? (
            <div className="rounded-xl border border-line bg-card px-6 py-20 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-gold/50 bg-sand text-wine">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-6 w-6" aria-hidden>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.2-3.2" strokeLinecap="round" />
                </svg>
              </span>
              <p className="mt-5 font-display text-2xl font-bold">مفيش إعلانات مطابقة للبحث</p>
              <p className="mt-1 text-sm text-muted">جرّب تغيّر الكلمة أو تشيل بعض الفلاتر.</p>
              <Link href="/ads" className="btn btn-primary mt-6 px-6 py-2.5 text-sm">
                عرض كل الإعلانات
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3">
              {ads.map((ad, index) => (
                <AdCard
                  key={ad.id}
                  ad={ad}
                  favorited={favoriteSet.has(ad.id)}
                  priority={index < 6}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
