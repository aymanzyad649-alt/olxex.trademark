import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CITY_GROUPS } from "@/lib/constants";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import CollapsibleFilters from "@/components/CollapsibleFilters";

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

// ستايل الفلاتر: خط سفلي رفيع بدل الصناديق، زي فورمات المجلات.
const inputClass =
  "w-full border-0 border-b border-line bg-transparent px-0 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";
const labelClass = "mb-1 block text-[10px] font-bold text-muted";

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

  const [categories, ads] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.ad.findMany({ where, orderBy, take: 40, include: { category: true } }),
  ]);

  // اسم القسم الحالي بنستخدمه في العنوان لو فلتر قسم مختار.
  const activeCategory = categories.find((category) => category.slug === categorySlug);

  // الفلاتر النشطة بتظهر كسطر نصي صغير تحت العنوان.
  const activeFilters = [
    q && `بحث: ${q}`,
    activeCategory && `القسم: ${activeCategory.name}`,
    city && `المدينة: ${city}`,
    (minPrice || maxPrice) && `السعر: ${minPrice || 0} - ${maxPrice || "∞"}`,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      {/* مسار التنقل */}
      <div className="flex items-center gap-2 text-[10.5px] text-muted">
        <Link href="/" className="transition hover:text-wine">الرئيسية</Link>
        <span className="text-gold">/</span>
        <span>{activeCategory ? activeCategory.name : "كل الإعلانات"}</span>
      </div>

      {/* عنوان الصفحة */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">
            {activeCategory ? activeCategory.name : "الإعلانات"}{" "}
            <span className="font-sans text-sm font-normal text-muted">({ads.length})</span>
          </h1>
        </div>

        <Link
          href="/ads/new"
          className="rounded-full border border-wine bg-wine px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-wine-dark"
        >
          + أضف إعلان
        </Link>
      </div>

      {/* سطر الفلاتر النشطة */}
      {activeFilters.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          {activeFilters.map((filter) => (
            <span key={filter} className="flex items-center gap-3">
              <span>{filter}</span>
              <span className="text-gold" aria-hidden>·</span>
            </span>
          ))}
          <Link href="/ads" className="text-wine underline decoration-gold underline-offset-4">
            مسح الكل
          </Link>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* ===== الفلاتر على الجانب ===== */}
        <aside className="w-full lg:sticky lg:top-[178px] lg:w-[240px] lg:shrink-0">
          <CollapsibleFilters>
            <form action="/ads" className="mt-4 rounded-2xl border border-line bg-card p-5 lg:mt-0 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
              <div className="mb-5 hidden items-center justify-between border-b border-ink pb-3 lg:flex">
                <span className="text-[9px] font-bold tracking-[0.22em] text-muted" dir="ltr">FILTERS</span>
                <span className="font-display text-lg font-bold">الفلاتر</span>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>كلمة البحث</label>
                  <input type="text" name="q" defaultValue={q} placeholder="مثلًا: آيفون" className={inputClass} />
                </div>

                <div>
                  <label className={labelClass}>القسم</label>
                  <select name="category" defaultValue={categorySlug} className={inputClass}>
                    <option value="">كل الأقسام</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.slug}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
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

                <div>
                  <label className={labelClass}>السعر (جنيه)</label>
                  <div className="flex gap-3">
                    <input type="number" name="min" defaultValue={minPrice} placeholder="من" min={0} className={inputClass} />
                    <input type="number" name="max" defaultValue={maxPrice} placeholder="إلى" min={0} className={inputClass} />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>الترتيب</label>
                  <select name="sort" defaultValue={sort} className={inputClass}>
                    <option value="newest">الأحدث</option>
                    <option value="cheapest">الأرخص سعرًا</option>
                    <option value="expensive">الأغلى سعرًا</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full border border-wine bg-wine py-2.5 text-[12px] font-bold text-white transition hover:bg-wine-dark"
                >
                  تطبيق الفلاتر
                </button>
                <Link href="/ads" className="block text-center text-[10.5px] text-muted underline decoration-gold underline-offset-4 transition hover:text-wine">
                  مسح كل الفلاتر
                </Link>
              </div>
            </form>
          </CollapsibleFilters>
        </aside>

        {/* ===== النتائج ===== */}
        <section className="min-w-0 flex-1">
          {ads.length === 0 ? (
            <div className="rounded-3xl border border-line bg-card px-6 py-20 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-gold/50 bg-sand text-wine">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-6 w-6" aria-hidden>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.2-3.2" strokeLinecap="round" />
                </svg>
              </span>
              <p className="mt-5 font-display text-2xl font-bold">مفيش إعلانات مطابقة للبحث</p>
              <p className="mt-1 text-sm text-muted">جرّب تغيّر الكلمة أو تشيل بعض الفلاتر.</p>
              <Link href="/ads" className="mt-6 inline-block rounded-full bg-wine px-6 py-2.5 text-sm font-bold text-white">
                عرض كل الإعلانات
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
              {ads.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
