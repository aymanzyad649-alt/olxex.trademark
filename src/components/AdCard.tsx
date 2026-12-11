import Link from "next/link";
import { formatPrice, parseImages, timeAgo } from "@/lib/utils";
import CategoryIcon from "./CategoryIcon";
import SmartImage from "./SmartImage";
import FavoriteButton from "./FavoriteButton";
import SwordHover from "./SwordHover";

// شكل البيانات اللي الكارت محتاجها.
export type AdCardData = {
  id: string;
  title: string;
  price: number;
  city: string;
  images: string;
  createdAt: Date;
  category: { name: string; icon: string; slug: string } | null;
};

// كارت الإعلان بنمط دوبيزل: صورة بإطار، قلب حفظ فوقها،
// وبعدها السعر بالخط العريض ثم العنوان ثم المدينة والتاريخ.
export default function AdCard({
  ad,
  favorited = false,
  priority = false,
}: {
  ad: AdCardData;
  favorited?: boolean;
  priority?: boolean;
}) {
  const cover = parseImages(ad.images)[0];

  return (
    <article className="group relative">
      <Link
        href={`/ads/${ad.id}`}
        className="card-lift blade-card block overflow-hidden rounded-lg border border-line bg-card"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-sand">
          {cover ? (
            <SmartImage
              src={cover}
              alt={ad.title}
              eager={priority}
              className="zoom-img object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-wine/20">
              <CategoryIcon slug={ad.category?.slug ?? ""} className="h-12 w-12" />
            </div>
          )}

          {/* تأثير السلاش والبتلات على الهوفر */}
          <SwordHover />

          {/* اسم القسم كتيكيت صغير */}
          {ad.category && (
            <span className="absolute bottom-2 right-2 rounded bg-deep/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              {ad.category.name}
            </span>
          )}
        </div>

        <div className="px-3 pb-3 pt-2.5">
          <p className="text-[15px] font-bold leading-6 text-ink">{formatPrice(ad.price)}</p>
          <h3 className="mt-0.5 line-clamp-2 min-h-[40px] break-words text-[13px] leading-5 text-ink/75">
            {ad.title}
          </h3>
          <p className="mt-2 flex items-center gap-1 text-[11px] text-muted">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3 w-3 shrink-0" aria-hidden>
              <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span className="truncate">{ad.city}</span>
            <span className="text-line" aria-hidden>|</span>
            <span className="shrink-0">{timeAgo(ad.createdAt)}</span>
          </p>
        </div>
      </Link>

      {/* القلب بره اللينك عشان الكليك عليه ميفتحش الإعلان */}
      <div className="absolute left-2 top-2 z-10">
        <FavoriteButton adId={ad.id} initialFavorited={favorited} variant="icon" />
      </div>
    </article>
  );
}
