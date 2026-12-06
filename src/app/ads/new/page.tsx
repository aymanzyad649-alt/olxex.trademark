import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import NewAdForm from "@/components/NewAdForm";

// الصفحة محمية عن طريق proxy (لازم تسجيل دخول)، وبتقرأ الأقسام.
export const dynamic = "force-dynamic";

// صفحة خاصة بالنشر، فمش محتاجين جوجل يفهرسها.
export const metadata: Metadata = buildMetadata({
  title: "أضف إعلانك",
  description: "انشر إعلان جديد مجانًا على أوكليكس في دقائق.",
  keywords: ["إضافة إعلان", "نشر إعلان", "بيع"],
  noIndex: true,
});

export default async function NewAdPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      <div className="border-b border-line pb-6">
        <p className="text-[8.5px] font-bold tracking-[0.32em] text-gold" dir="ltr">
          PLACE AN AD
        </p>
        <h1 className="mt-1.5 font-display text-4xl font-bold sm:text-5xl">أضف إعلانك</h1>
        <p className="mt-2 text-[12.5px] text-muted">
          كل ما تكتب تفاصيل أوضح وصور أحسن، كل ما تبيع أسرع.
        </p>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-3xl border border-line bg-card p-6 sm:p-8">
          <NewAdForm categories={categories} />
        </div>

        <aside className="space-y-5">
          <div className="border-t border-ink pt-4">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-sm font-bold text-gold" dir="ltr">01</span>
              <h2 className="font-display text-xl font-bold">نصائح لإعلان ناجح</h2>
            </div>

            <ul className="mt-3 space-y-3 text-[12px] leading-6 text-ink/65">
              <li className="flex gap-2.5">
                <span className="mt-2.5 h-1 w-1 shrink-0 bg-gold" aria-hidden />
                صور واضحة من أكتر من زاوية بتزوّد فرص البيع.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2.5 h-1 w-1 shrink-0 bg-gold" aria-hidden />
                اكتب حالة المنتج والعيوب بصراحة.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2.5 h-1 w-1 shrink-0 bg-gold" aria-hidden />
                حط سعر قريب من سعر السوق.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2.5 h-1 w-1 shrink-0 bg-gold" aria-hidden />
                اتأكد إن رقم التواصل شغّال.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-gold/40 bg-gold-soft/40 p-4 text-[11.5px] leading-6 text-ink/70">
            إعلانك هيظهر فورًا بعد النشر، وتقدر تحذفه في أي وقت من لوحة الحساب.
          </div>
        </aside>
      </div>
    </div>
  );
}
