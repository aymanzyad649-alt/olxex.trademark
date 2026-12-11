import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstLetter, formatPrice, parseImages, timeAgo } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import FavoriteButton from "@/components/FavoriteButton";
import ImageGallery from "@/components/ImageGallery";
import JsonLd from "@/components/JsonLd";
import ShareAdButton from "@/components/ShareAdButton";
import { adJsonLd } from "@/lib/structured-data";

// صفحة تفاصيل الإعلان بتقرأ البيانات الحية من الداتابيز.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function toWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `2${digits}`;
  return digits;
}

// عنوان الصفحة في التاب بيبقى اسم الإعلان، مع وصف وصورة للمشاركة.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  const ad = await prisma.ad.findUnique({
    where: { id },
    select: { title: true, description: true, images: true, city: true },
  });

  // لو الإعلان مش موجود بنعلّم الصفحة noindex.
  if (!ad) {
    return buildMetadata({
      title: "الإعلان غير موجود",
      description: "الإعلان اللي بتدور عليه مش موجود أو اتحذف من أوكليكس.",
      noIndex: true,
    });
  }

  const cover = parseImages(ad.images)[0];

  return buildMetadata({
    title: ad.title,
    description: ad.description.slice(0, 160),
    path: `/ads/${id}`,
    image: cover,
    keywords: [ad.city, "إعلان", ad.title],
  });
}

export default async function AdDetailsPage({ params }: Props) {
  const { id } = await params;

  // بنجيب الإعلان مع التصنيف وبيانات صاحبه (من غير الباسورد).
  const ad = await prisma.ad.findUnique({
    where: { id },
    include: {
      category: true,
      user: {
        select: { id: true, name: true, city: true, phone: true, createdAt: true },
      },
    },
  });

  if (!ad) notFound();

  const [session, relatedAds] = await Promise.all([
    auth(),
    prisma.ad.findMany({
      where: { categoryId: ad.categoryId, id: { not: ad.id } },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { category: true },
    }),
  ]);

  const currentUserId = session?.user?.id;

  const userFavorites = currentUserId
    ? await prisma.favorite.findMany({
        where: {
          userId: currentUserId,
          adId: { in: [ad.id, ...relatedAds.map((item) => item.id)] },
        },
        select: { adId: true },
      })
    : [];
  const favoriteSet = new Set(userFavorites.map((item) => item.adId));

  const images = parseImages(ad.images);
  const isOwner = currentUserId === ad.userId;
  const whatsappNumber = ad.user.phone ? toWhatsAppPhone(ad.user.phone) : "";

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-28 pt-6 sm:px-5 sm:py-8 md:pb-8">
      {/* بيانات منظمة للإعلان: بتساعد جوجل يعرض السعر والحالة في النتائج */}
      {adJsonLd({
        id: ad.id,
        title: ad.title,
        description: ad.description,
        price: ad.price,
        city: ad.city,
        images,
        categoryName: ad.category.name,
        sellerName: ad.user.name,
      }).map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}

      {/* مسار التنقل */}
      <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
        <Link href="/" className="transition hover:text-wine">الرئيسية</Link>
        <span className="text-gold">/</span>
        <Link href={`/ads?category=${ad.category.slug}`} className="transition hover:text-wine">
          {ad.category.name}
        </Link>
        <span className="text-gold">/</span>
        <span className="truncate font-semibold text-ink/75">{ad.title}</span>
      </div>

      <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ===== الصور + العنوان + الوصف + التفاصيل ===== */}
        <article className="min-w-0 space-y-6">
          <ImageGallery images={images} title={ad.title} categorySlug={ad.category.slug} />

          {/* العنوان والمعلومات الأساسية */}
          <div className="rounded-xl border border-line bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="font-display text-3xl font-bold leading-none text-wine sm:text-[34px]">
                {formatPrice(ad.price)}
              </p>
              <ShareAdButton title={ad.title} />
            </div>

            <h1 className="mt-3 break-words text-xl font-bold leading-snug text-ink sm:text-2xl">
              {ad.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3.5 w-3.5 text-wine" aria-hidden>
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {ad.city}
              </span>
              <span className="text-gold" aria-hidden>·</span>
              <span>{timeAgo(ad.createdAt)}</span>
              <span className="text-gold" aria-hidden>·</span>
              <span>رقم الإعلان <span dir="ltr">{ad.id.slice(-8).toUpperCase()}</span></span>
            </div>
          </div>

          {/* تفاصيل الإعلان */}
          <div className="rounded-xl border border-line bg-card p-5">
            <h2 className="font-display text-xl font-bold text-ink">التفاصيل</h2>

            <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12.5px]">
                <span className="text-muted">القسم</span>
                <span className="font-semibold">{ad.category.name}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12.5px]">
                <span className="text-muted">المدينة</span>
                <span className="font-semibold">{ad.city}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12.5px]">
                <span className="text-muted">تاريخ النشر</span>
                <span className="font-semibold">
                  {ad.createdAt.toLocaleDateString("ar-EG", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12.5px]">
                <span className="text-muted">رقم الإعلان</span>
                <span className="font-semibold" dir="ltr">{ad.id.slice(-8).toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* الوصف */}
          <div className="rounded-xl border border-line bg-card p-5">
            <h2 className="font-display text-xl font-bold text-ink">الوصف</h2>

            <p className="mt-3 whitespace-pre-line break-words text-[13.5px] leading-7 text-ink/80">
              {ad.description}
            </p>
          </div>
        </article>

        {/* ===== بطاقة البائع والتواصل ===== */}
        <aside className="min-w-0">
          <div className="rounded-xl border border-line border-t-2 border-t-gold bg-card p-5 lg:sticky lg:top-[176px]">
            {/* بيانات البائع */}
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-wine font-display text-xl font-bold text-white">
                {firstLetter(ad.user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-ink">{ad.user.name}</p>
                <p className="text-[11.5px] text-muted">
                  عضو منذ{" "}
                  {ad.user.createdAt.toLocaleDateString("ar-EG", {
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            {ad.user.phone && (
              <div className="mt-4 rounded-lg border border-line bg-paper/60 px-3.5 py-2.5 text-center text-[13px] font-bold text-ink" dir="ltr">
                {ad.user.phone}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {ad.user.phone ? (
                <>
                  <a
                    href={`tel:${ad.user.phone}`}
                    className="btn btn-primary w-full py-3 text-[13px]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden>
                      <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
                    </svg>
                    اتصل بالبائع
                  </a>

                  {whatsappNumber && (
                    <a
                      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحبًا، مهتم بإعلانك على أوكليكس: ${ad.title}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline w-full py-2.5 text-[13px]"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-wine" aria-hidden>
                        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1-1.4-.5-3-1.7-4.1-3.2-.7-.9-1.2-2-1.2-2.9 0-.6.3-1.4.7-1.8.2-.2.4-.3.6-.3h.5c.2 0 .3.1.4.3l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.1-.1.2 0 .4.4.7 1.4 1.7 2.3 2.1.2.1.3.1.4 0l.5-.5c.1-.1.3-.2.5-.1l1.6.7c.2.1.3.2.3.4 0 .2 0 .8-.3 1.2Z" />
                      </svg>
                      تواصل واتساب
                    </a>
                  )}
                </>
              ) : (
                <p className="rounded-lg border border-line py-3 text-center text-[12px] text-muted">
                  البائع مضافش رقم هاتف
                </p>
              )}

              <FavoriteButton adId={ad.id} initialFavorited={favoriteSet.has(ad.id)} showLabel />
            </div>

            {/* الموقع */}
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-[11px] font-bold text-muted">الموقع</p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-wine" aria-hidden>
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {ad.city}
              </p>
            </div>

            {/* تنبيه الأمان */}
            <div className="mt-5 rounded-lg border-r-2 border-wine bg-sand/70 p-3.5 text-[11px] leading-5 text-ink/70">
              <p className="font-bold text-wine">سلامتك تهمنا</p>
              <p className="mt-0.5">اتفق على المقابلة في مكان عام، وافحص المنتج كويس قبل ما تدفع.</p>
            </div>
          </div>

          {/* صاحب الإعلان بيشوف رابط للوحة حسابه */}
          {isOwner && (
            <div className="mt-4 rounded-xl border border-gold/50 bg-gold-soft/60 p-4 text-sm">
              <p className="font-bold text-wine">ده إعلانك أنت</p>
              <div className="mt-2 flex items-center gap-4">
                <Link href={`/ads/${ad.id}/edit`} className="text-[12px] font-bold text-wine underline decoration-gold underline-offset-4">
                  تعديل الإعلان
                </Link>
                <Link href="/dashboard" className="text-[12px] font-bold text-wine underline decoration-gold underline-offset-4">
                  إدارة إعلاناتي
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* إعلانات مشابهة زي دوبيزل */}
      {relatedAds.length > 0 && (
        <section className="mt-12 border-t border-line pt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-ink">إعلانات مشابهة في {ad.category.name}</h2>
            <Link
              href={`/ads?category=${ad.category.slug}`}
              className="text-[12.5px] font-bold text-wine hover:underline"
            >
              عرض المزيد
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {relatedAds.map((item) => (
              <AdCard key={item.id} ad={item} favorited={favoriteSet.has(item.id)} />
            ))}
          </div>
        </section>
      )}

      {/* شريط تواصل ثابت أسفل الموبايل زي صفحة الإعلان في دوبيزل */}
      <div className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/97 px-3 py-2.5 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="me-auto min-w-0">
            <p className="truncate text-[15px] font-bold leading-6 text-wine">
              {formatPrice(ad.price)}
            </p>
            <p className="truncate text-[10.5px] text-muted">{ad.title}</p>
          </div>

          {ad.user.phone ? (
            <>
              <a
                href={`tel:${ad.user.phone}`}
                className="btn btn-primary h-10 shrink-0 px-4 text-[12px]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden>
                  <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
                </svg>
                اتصل
              </a>

              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`مرحبًا، مهتم بإعلانك على أوكليكس: ${ad.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline h-10 shrink-0 px-4 text-[12px]"
                >
                  واتساب
                </a>
              )}
            </>
          ) : (
            <FavoriteButton adId={ad.id} initialFavorited={favoriteSet.has(ad.id)} showLabel />
          )}
        </div>
      </div>
    </div>
  );
}
