"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

// قائمة الترتيب فوق النتائج زي دوبيزل: بتغيّر باراميتر sort في اللينك
// من غير ما تعمل reload كامل للصفحة.
export default function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    const sort = event.currentTarget.value;

    if (sort && sort !== "newest") {
      params.set("sort", sort);
    } else {
      params.delete("sort");
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <label className="flex items-center gap-2 text-[12px] text-muted">
      <span className="hidden font-semibold sm:inline">ترتيب حسب</span>
      <span className="relative">
        <select
          value={value}
          onChange={handleChange}
          aria-label="ترتيب النتائج"
          className="h-9 cursor-pointer appearance-none rounded-lg border border-line bg-card ps-3 pe-8 text-[12px] font-bold text-ink outline-none transition hover:border-wine/50 focus:border-wine"
        >
          <option value="newest">الأحدث أولًا</option>
          <option value="cheapest">الأقل سعرًا</option>
          <option value="expensive">الأعلى سعرًا</option>
        </select>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </label>
  );
}
