"use client";

import { useRouter } from "next/navigation";

// فورم الفلاتر: بنشيل القيم الفاضية قبل ما نبني اللينك،
// عشان الرابط يفضل نضيف زي /ads?category=cars&sort=cheapest
// بدل ما يبقى مليان q=&city=&min=...
export default function FilterForm({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [key, rawValue] of data.entries()) {
      const value = String(rawValue).trim();

      // الترتيب الافتراضي مش محتاج يتحط في اللينك.
      if (key === "sort" && (!value || value === "newest")) continue;
      if (value) params.set(key, value);
    }

    const query = params.toString();
    router.push(query ? `/ads?${query}` : "/ads");
  }

  return (
    <form action="/ads" onSubmit={handleSubmit}>
      {children}
    </form>
  );
}
