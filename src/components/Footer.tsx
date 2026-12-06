import Link from "next/link";
import { SITE_EMAIL, SITE_PHONE } from "@/lib/constants";

// الفوتر: خلفية غامقة، اسم الموقع، وروابط الأقسام الأساسية.
export default function Footer() {
  return (
    <footer className="mt-20 border-t border-gold/40 bg-deep text-white/75">
      <div className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
          {/* هوية الموقع */}
          <div>
            <p className="font-display text-3xl font-bold text-white">أوكليكس</p>

            <p className="mt-4 max-w-xs text-[12.5px] leading-7">
              منصة إعلانات مبوبة تساعدك تبيع وتشتري أي حاجة، من موبايل لحد عربية، ومن غير وسيط.
            </p>
          </div>

          {/* روابط سريعة */}
          <div>
            <h3 className="mb-4 text-[13px] font-bold text-gold-soft">روابط سريعة</h3>
            <ul className="space-y-2.5 text-[12.5px]">
              <li><Link href="/ads" className="transition hover:text-white">كل الإعلانات</Link></li>
              <li><Link href="/ads/new" className="transition hover:text-white">أضف إعلانك</Link></li>
              <li><Link href="/favorites" className="transition hover:text-white">المفضلة</Link></li>
              <li><Link href="/dashboard" className="transition hover:text-white">حسابي</Link></li>
            </ul>
          </div>

          {/* الأقسام */}
          <div>
            <h3 className="mb-4 text-[13px] font-bold text-gold-soft">الأقسام</h3>
            <ul className="space-y-2.5 text-[12.5px]">
              <li><Link href="/ads?category=cars" className="transition hover:text-white">سيارات</Link></li>
              <li><Link href="/ads?category=real-estate" className="transition hover:text-white">عقارات</Link></li>
              <li><Link href="/ads?category=mobiles" className="transition hover:text-white">موبايلات</Link></li>
              <li><Link href="/ads?category=jobs" className="transition hover:text-white">وظائف</Link></li>
            </ul>
          </div>

          {/* التواصل */}
          <div>
            <h3 className="mb-4 text-[13px] font-bold text-gold-soft">التواصل</h3>
            <p className="max-w-xs text-[12.5px] leading-7">
              للاستفسارات والدعم، تواصل معنا:
            </p>
            <a
              href={`tel:${SITE_PHONE}`}
              dir="ltr"
              className="mt-2 inline-block text-[13px] font-semibold text-white transition hover:text-gold-soft"
            >
              اتصال: +20 101 310 3189
            </a>
            <a
              href={`https://wa.me/${SITE_PHONE.slice(1)}`}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="mt-2 block text-[13px] font-semibold text-white transition hover:text-gold-soft"
            >
              واتساب: +20 101 310 3189
            </a>
            <a
              href={`mailto:${SITE_EMAIL}`}
              dir="ltr"
              className="mt-2 block text-[13px] text-white/85 transition hover:text-gold-soft"
            >
              {SITE_EMAIL}
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[10.5px] sm:flex-row">
          <p>© {new Date().getFullYear()} أوكليكس — كل الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}
