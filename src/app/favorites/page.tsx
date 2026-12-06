import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import AdCard from "@/components/AdCard";
import FavoriteButton from "@/components/FavoriteButton";

// المفضلة مرتبطة بالمستخدم الحالي، فالصفحة لازم تتولد عند كل طلب.
export const dynamic = "force-dynamic";

// صفحة خاصة، فبنمنع جوجل من فهرستها.
export const metadata = buildMetadata({
  title: "المفضلة",
  description: "كل الإعلانات اللي حفظتها على أوكليكس في مكان واحد.",
  noIndex: true,
});

export default async function FavoritesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/favorites");
  }

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    include: { ad: { include: { category: true } } },
    orderBy: { id: "desc" },
  });

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      <div className="border-b border-line pb-6">
        <p className="text-[8.5px] font-bold tracking-[0.32em] text-gold" dir="ltr">
          SAVED
        </p>
        <h1 className="mt-1.5 font-display text-4xl font-bold sm:text-5xl">المفضلة</h1>
        <p className="mt-2 text-[12px] text-muted">
          {favorites.length > 0
            ? `${favorites.length} إعلان محفوظ — كلهم في مكان واحد`
            : "الإعلانات اللي بتحبها هتظهر هنا"}
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="mt-7 rounded-3xl border border-line bg-card px-6 py-20 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-gold/50 bg-sand text-wine">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-6 w-6" aria-hidden>
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />
            </svg>
          </span>
          <p className="mt-5 font-display text-2xl font-bold">لسه مضفتش أي إعلان للمفضلة</p>
          <p className="mt-1 text-sm text-muted">
            وأنت بتتصفح، دوس على القلب عشان تحفظ الإعلان وترجعله بسهولة.
          </p>
          <Link href="/ads" className="mt-6 inline-block rounded-full bg-wine px-6 py-2.5 text-sm font-bold text-white">
            تصفّح الإعلانات
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {favorites.map((favorite) => (
            <div key={favorite.id} className="flex flex-col gap-3">
              <AdCard ad={favorite.ad} />
              <FavoriteButton adId={favorite.ad.id} initialFavorited showLabel />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
