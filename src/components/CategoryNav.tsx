"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

type CategoryOption = { id: string; name: string; slug: string };

// شريط الأقسام تحت الهيدر زي دوبيزل: نص بس، والقسم المفتوح عليه خط سفلي.
export default function CategoryNav({ categories }: { categories: CategoryOption[] }) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "";

  const base = "relative shrink-0 px-3 py-3 text-[13px] font-bold transition-colors duration-150";
  const idle = "text-ink/65 hover:text-wine";
  const active = "text-wine";

  return (
    <div className="no-scrollbar mx-auto flex max-w-[1240px] items-center gap-0.5 overflow-x-auto px-2 sm:px-4">
      <Link
        href="/ads"
        className={`${base} ${activeCategory ? idle : active}`}
      >
        كل الإعلانات
        {!activeCategory && (
          <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-wine" aria-hidden />
        )}
      </Link>

      {categories.map((category) => {
        const isActive = activeCategory === category.slug;
        return (
          <Link
            key={category.id}
            href={`/ads?category=${category.slug}`}
            className={`${base} ${isActive ? active : idle}`}
          >
            {category.name}
            {isActive && (
              <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-wine" aria-hidden />
            )}
          </Link>
        );
      })}
    </div>
  );
}
