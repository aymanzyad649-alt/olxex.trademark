import Link from "next/link";
import { formatPrice, parseImages, timeAgo } from "@/lib/utils";
import CategoryIcon from "./CategoryIcon";
import SmartImage from "./SmartImage";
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

// كارت الإعلان بأسلوب المجلات: الصورة والعنوان أولًا، ثم السعر والموقع.
export default function AdCard({ ad }: { ad: AdCardData }) {
  const cover = parseImages(ad.images)[0];

  return (
    <Link href={`/ads/${ad.id}`} className="group blade-card block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-sand">
        {cover ? (
          <SmartImage
            src={cover}
            alt={ad.title}
            className="object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          // لو الإعلان ملوش صورة، بنعرض أيقونة قسمه
          <div className="grid h-full w-full place-items-center text-wine/25">
            <CategoryIcon slug={ad.category?.slug ?? ""} className="h-12 w-12" />
          </div>
        )}

        {/* تأثير السلاش والبتلات على الهوفر */}
        <SwordHover />

        {/* اسم القسم كتيكيت صغير في الكورنر */}
        {ad.category && (
          <span className="absolute right-0 top-0 z-10 rounded-bl-lg border-b border-l border-line bg-card/95 px-2.5 py-1 text-[9.5px] font-bold text-wine">
            {ad.category.name}
          </span>
        )}
      </div>

      <div className="pt-3">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-6 text-ink transition group-hover:text-wine">
          {ad.title}
        </h3>

        <p className="mt-1 font-display text-[16px] font-bold leading-6 text-wine">
          {formatPrice(ad.price)}
        </p>

        <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[10.5px] text-muted">
          <span className="flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-3 w-3" aria-hidden>
              <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {ad.city}
          </span>
          <span>{timeAgo(ad.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
