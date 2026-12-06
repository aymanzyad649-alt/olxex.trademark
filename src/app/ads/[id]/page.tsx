import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstLetter, formatPrice, parseImages, timeAgo } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import FavoriteButton from "@/components/FavoriteButton";
import ImageGallery from "@/components/ImageGallery";

// صفحة تفاصيل الإعلان بتقرأ البيانات الحية من الداتابيز.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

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

  const session = await auth();
  const currentUserId = session?.user?.id;

  // هل الإعلان محفوظ في مفضلة المستخدم الحالي؟
  const favorite = currentUserId
    ? await prisma.favorite.findUnique({
        where: { userId_adId: { userId: currentUserId, adId: ad.id } },
      })
    : null;

  const images = parseImages(ad.images);
  const isOwner = currentUserId === ad.userId;

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      {/* مسار التنقل */}
      <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-muted">
        <Link href="/" className="transition hover:text-wine">الرئيسية</Link>
        <span className="text-gold">/</span>
        <Link href={`/ads?category=${ad.category.slug}`} className="transition hover:text-wine">
          {ad.category.name}
        </Link>
        <span className="text-gold">/</span>
        <span className="truncate">{ad.title}</span>
      </div>

      <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* ===== المقال: العنوان + الصور + الوصف ===== */}
        <article className="min-w-0">
          <p className="flex items-center gap-3 text-[10px] font-bold text-gold">
            <span className="h-px w-8 bg-gold" aria-hidden />
            {ad.category.name}
          </p>

          <h1 className="mt-3 font-display text-3xl font-bold leading-[1.4] sm:text-[40px]">
            {ad.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line pb-5 text-[11px] text-muted">
            <span>{ad.city}</span>
            <span className="text-gold" aria-hidden>·</span>
            <span>{timeAgo(ad.createdAt)}</span>
            <span className="text-gold" aria-hidden>·</span>
            <span>رقم الإعلان <span dir="ltr">{ad.id.slice(-8).toUpperCase()}</span></span>
          </div>

          <div className="mt-6">
            <ImageGallery images={images} title={ad.title} categorySlug={ad.category.slug} />
          </div>

          {/* الوصف */}
          <div className="mt-9 border-t border-ink pt-5">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-sm font-bold text-gold" dir="ltr">01</span>
              <h2 className="font-display text-2xl font-bold">الوصف</h2>
            </div>

            <p className="mt-4 whitespace-pre-line text-[13.5px] leading-8 text-ink/75">
              {ad.description}
            </p>
          </div>

          {/* تفاصيل الإعلان */}
          <div className="mt-8 border-t border-line pt-5">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-sm font-bold text-gold" dir="ltr">02</span>
              <h2 className="font-display text-2xl font-bold">التفاصيل</h2>
            </div>

            <div className="mt-4 grid gap-x-10 sm:grid-cols-2">
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12px]">
                <span className="text-muted">القسم</span>
                <span className="font-semibold">{ad.category.name}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12px]">
                <span className="text-muted">المدينة</span>
                <span className="font-semibold">{ad.city}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12px]">
                <span className="text-muted">تاريخ النشر</span>
                <span className="font-semibold">
                  {ad.createdAt.toLocaleDateString("ar-EG", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-line py-2.5 text-[12px]">
                <span className="text-muted">رقم الإعلان</span>
                <span className="font-semibold" dir="ltr">{ad.id.slice(-8).toUpperCase()}</span>
              </div>
            </div>
          </div>
        </article>

        {/* ===== بطاقة السعر والتواصل ===== */}
        <aside className="min-w-0">
          <div className="rounded-3xl border border-line border-t-2 border-t-gold bg-card p-6 lg:sticky lg:top-[178px]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[8.5px] font-bold tracking-[0.28em] text-gold" dir="ltr">PRICE</p>
                <p className="mt-1 font-display text-[32px] font-bold leading-none text-wine">
                  {formatPrice(ad.price)}
                </p>
              </div>

              <span className="rounded-full border border-line px-2 py-1 text-[10px] text-muted">
                {timeAgo(ad.createdAt)}
              </span>
            </div>

            <h2 className="mt-4 text-[13px] font-semibold leading-6 text-ink/75">{ad.title}</h2>
            <p className="mt-1 text-[11px] text-muted">{ad.city}</p>

            <div className="mt-5 space-y-2">
              {ad.user.phone ? (
                <a
                  href={`tel:${ad.user.phone}`}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4" aria-hidden>
                    <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
                  </svg>
                  اتصل بالبائع
                </a>
              ) : (
                <p className="rounded-2xl border border-line py-3 text-center text-[12px] text-muted">
                  البائع مضافش رقم هاتف
                </p>
              )}

              <FavoriteButton adId={ad.id} initialFavorited={Boolean(favorite)} showLabel />
            </div>

            {/* بيانات البائع */}
            <div className="mt-6 border-t border-line pt-5">
              <p className="mb-3 text-[8.5px] font-bold tracking-[0.28em] text-gold" dir="ltr">SELLER</p>

              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-wine font-display text-lg font-bold text-white">
                  {firstLetter(ad.user.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold">{ad.user.name}</p>
                  <p className="text-[10.5px] text-muted">
                    عضو منذ{" "}
                    {ad.user.createdAt.toLocaleDateString("ar-EG", {
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>

              {ad.user.phone && (
                <p className="mt-3 text-[12px] font-semibold text-ink/70" dir="ltr">
                  {ad.user.phone}
                </p>
              )}
            </div>

            {/* تنبيه الأمان */}
            <p className="mt-5 rounded-xl border-r-2 border-wine bg-sand/70 p-3 text-[10.5px] leading-5 text-ink/65">
              نصيحة أمان: اتفق على مكان عام، واتأكد من المنتج قبل ما تدفع.
            </p>
          </div>

          {/* صاحب الإعلان بيشوف رابط للوحة حسابه */}
          {isOwner && (
            <div className="mt-4 rounded-2xl border border-gold/50 bg-gold-soft/60 p-4 text-sm">
              <p className="font-bold text-wine">ده إعلانك أنت</p>
              <Link href="/dashboard" className="mt-1 inline-block text-[12px] font-bold text-wine underline decoration-gold underline-offset-4">
                إدارة إعلاناتي
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
