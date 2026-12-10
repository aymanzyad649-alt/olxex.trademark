import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { firstLetter, formatNumber, formatPrice, parseImages } from "@/lib/utils";
import DeleteAdButton from "@/components/DeleteAdButton";
import CategoryIcon from "@/components/CategoryIcon";
import SmartImage from "@/components/SmartImage";

// لوحة الحساب: بياناتك + إحصائياتك + إعلاناتك.
export const dynamic = "force-dynamic";

// صفحة خاصة، فبنمنع جوجل من فهرستها.
export const metadata = buildMetadata({
  title: "حسابي",
  description: "إدارة إعلاناتك وبيانات حسابك على أوكليكس.",
  noIndex: true,
});

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const [user, ads, favoritesCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, city: true, phone: true, createdAt: true },
    }),
    prisma.ad.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: { category: true },
    }),
    prisma.favorite.count({ where: { userId: session.user.id } }),
  ]);

  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      {/* رأس الصفحة */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-wine font-display text-3xl font-bold text-white">
            {firstLetter(user.name)}
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">{user.name}</h1>
            <p className="mt-1 text-[11.5px] text-muted">{user.email}</p>
          </div>
        </div>

        <Link
          href="/ads/new"
          className="rounded-full border border-wine bg-wine px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-wine-dark"
        >
          + إعلان جديد
        </Link>
      </div>

      {/* إحصائيات */}
      <div className="grid grid-cols-3 divide-x divide-x-reverse divide-line border-b border-line">
        <div className="py-5 pl-4">
          <p className="font-display text-3xl font-bold leading-none">{formatNumber(ads.length)}</p>
          <p className="mt-1.5 text-[10px] text-muted">إعلاناتي</p>
        </div>
        <div className="py-5 pr-4">
          <p className="font-display text-3xl font-bold leading-none">{formatNumber(favoritesCount)}</p>
          <p className="mt-1.5 text-[10px] text-muted">المفضلة</p>
        </div>
        <div className="py-5 pr-4">
          <p className="text-[13px] font-bold">
            {user.createdAt.toLocaleDateString("ar-EG", { month: "long", year: "numeric" })}
          </p>
          <p className="mt-1.5 text-[10px] text-muted">تاريخ الانضمام</p>
        </div>
      </div>

      {/* بيانات التواصل */}
      <div className="grid gap-3 py-6 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-card px-4 py-3 text-[12px]">
          <span className="text-muted">المدينة: </span>
          <span className="font-semibold">{user.city || "غير محددة"}</span>
        </div>
        <div className="rounded-xl border border-line bg-card px-4 py-3 text-[12px]">
          <span className="text-muted">رقم التواصل: </span>
          <span className="font-semibold">{user.phone || "غير مضاف"}</span>
        </div>
      </div>

      {/* إعلاناتي */}
      <div className="mt-4 flex items-end justify-between border-b border-ink pb-3">
        <h2 className="font-display text-2xl font-bold">إعلاناتي</h2>
        <span className="text-[10.5px] text-muted">{formatNumber(ads.length)} إعلان</span>
      </div>

      {ads.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-line bg-card px-6 py-16 text-center">
          <p className="font-display text-2xl font-bold">لسه منشرتش أي إعلان</p>
          <p className="mt-1 text-sm text-muted">ابدأ بنشر أول إعلان ليك دلوقتي.</p>
          <Link href="/ads/new" className="mt-6 inline-block rounded-full bg-wine px-6 py-2.5 text-sm font-bold text-white">
            أضف إعلانك
          </Link>
        </div>
      ) : (
        <div className="mt-2">
          {ads.map((ad) => {
            const cover = parseImages(ad.images)[0];

            return (
              <div
                key={ad.id}
                className="flex flex-wrap items-center gap-4 border-b border-line py-4"
              >
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-sand">
                  {cover ? (
                    <SmartImage
                      key={cover}
                      src={cover}
                      alt={ad.title}
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-wine/25">
                      <CategoryIcon slug={ad.category.slug} className="h-6 w-6" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold">{ad.title}</p>
                  <p className="mt-1 text-[10.5px] text-muted">
                    {formatPrice(ad.price)} · {ad.category.name}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <Link
                    href={`/ads/${ad.id}`}
                    className="text-[11px] font-semibold text-wine underline decoration-gold underline-offset-4"
                  >
                    عرض
                  </Link>
                  <Link
                    href={`/ads/${ad.id}/edit`}
                    className="text-[11px] font-semibold text-wine underline decoration-gold underline-offset-4"
                  >
                    تعديل
                  </Link>
                  <DeleteAdButton adId={ad.id} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
