import Link from "next/link";

// الفوتر: خلفية غامقة، اسم الموقع بخط سيرِف كبير، وأعمدة لينكات بخطوط رفيعة.
export default function Footer() {
  return (
    <footer className="mt-20 border-t border-gold/40 bg-deep text-white/55">
      <div className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          {/* هوية الموقع */}
          <div>
            <p className="font-display text-3xl font-bold text-white">أوكليكس</p>
            <p className="mt-1 text-[8.5px] font-semibold tracking-[0.32em] text-gold" dir="ltr">
              MARKETPLACE
            </p>

            <p className="mt-5 max-w-xs text-[12.5px] leading-7">
              منصة إعلانات مبوبة تساعدك تبيع وتشتري أي حاجة، من موبايل لحد عربية، ومن غير وسيط.
            </p>

            {/* أيقونات التواصل الاجتماعي */}
            <div className="mt-6 flex gap-2">
              {[
                // تويتر / X
                "M4 4l7.5 9.5L4.5 20H7l5.7-6.4L17.5 20H20l-7.7-9.7L19.4 4H17l-5.3 6L7.5 4z",
                // انستجرام
                "M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5zm4 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm4.8-.9h.01",
                // واتساب
                "M4.5 19.5l1-3.6A8 8 0 1 1 8 19l-3.5.5zM9 8.5c-.3 0-.7.2-.9.4-.4.5-.6 1.1-.6 1.9 0 1.4 1 3 3.8 4.5 1.6.9 2.9 1 3.5.8.5-.1 1-.5 1.2-1 .1-.4.1-.8 0-1l-1.4-.7c-.2-.1-.4-.1-.6.1l-.5.6c-.1.2-.3.2-.5.1-.7-.3-1.9-1.2-2.4-2.1-.1-.2 0-.3.1-.4l.4-.5c.1-.2.1-.4 0-.6L10.3 9c-.1-.3-.3-.4-.6-.4z",
              ].map((path, index) => (
                <a
                  key={index}
                  href="#"
                  aria-label="حساب التواصل"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/12 text-white/50 transition hover:border-gold hover:text-gold"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4" aria-hidden>
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* روابط سريعة */}
          <div>
            <h3 className="mb-4 text-[10px] font-bold tracking-[0.22em] text-gold" dir="ltr">QUICK LINKS</h3>
            <ul className="space-y-2.5 text-[12.5px]">
              <li><Link href="/ads" className="transition hover:text-white">كل الإعلانات</Link></li>
              <li><Link href="/ads/new" className="transition hover:text-white">أضف إعلانك</Link></li>
              <li><Link href="/favorites" className="transition hover:text-white">المفضلة</Link></li>
              <li><Link href="/dashboard" className="transition hover:text-white">حسابي</Link></li>
            </ul>
          </div>

          {/* الأقسام */}
          <div>
            <h3 className="mb-4 text-[10px] font-bold tracking-[0.22em] text-gold" dir="ltr">SECTIONS</h3>
            <ul className="space-y-2.5 text-[12.5px]">
              <li><Link href="/ads?category=cars" className="transition hover:text-white">سيارات</Link></li>
              <li><Link href="/ads?category=real-estate" className="transition hover:text-white">عقارات</Link></li>
              <li><Link href="/ads?category=mobiles" className="transition hover:text-white">موبايلات</Link></li>
              <li><Link href="/ads?category=jobs" className="transition hover:text-white">وظائف</Link></li>
            </ul>
          </div>

          {/* التواصل */}
          <div>
            <h3 className="mb-4 text-[10px] font-bold tracking-[0.22em] text-gold" dir="ltr">CONTACT</h3>
            <ul className="space-y-2.5 text-[12.5px]">
              <li>support@olx-clone.local</li>
              <li>الرياض، المملكة العربية السعودية</li>
              <li>كل يوم من 9 صباحًا لـ 9 مساءً</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[10.5px] sm:flex-row">
          <p>© {new Date().getFullYear()} أوكليكس — كل الحقوق محفوظة.</p>
          <div className="flex gap-5">
            <Link href="#" className="transition hover:text-white">الشروط والأحكام</Link>
            <Link href="#" className="transition hover:text-white">سياسة الخصوصية</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
