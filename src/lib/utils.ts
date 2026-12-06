import { CURRENCY } from "./constants";

// دوال صغيرة بتتكرر في الواجهات، جمعناها هنا عشان منكررهاش.

// بيحوّل السعر لشكل مقروء بأرقام عربية، والصفر بيظهر "على السؤال".
export function formatPrice(price: number): string {
  if (!price || price <= 0) return "على السؤال";
  return `${price.toLocaleString("ar-EG")} ${CURRENCY}`;
}

// بيحوّل تاريخ النشر لجملة زي "منذ 5 دقايق" بدل التاريخ الكامل.
export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "الآن";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes.toLocaleString("ar-EG")} دقيقة`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours.toLocaleString("ar-EG")} ساعة`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days.toLocaleString("ar-EG")} يوم`;

  // لو بقاله أكتر من شهر، بنعرض التاريخ نفسه.
  return date.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
}

export function formatNumber(value: number): string {
  return value.toLocaleString("ar-EG");
}

// الإعلان مخزّن الصور كـ JSON string، والدالة دي بتحوله لمصفوفة بأمان.
// لو النص اتخرب لأي سبب، بنرجع مصفوفة فاضية بدل ما الصفحة تقع.
export function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((url) => typeof url === "string") : [];
  } catch {
    return [];
  }
}

// أول حرف من الاسم، بنستخدمه في دايرة الأفاتار.
export function firstLetter(name?: string | null): string {
  return name?.trim().charAt(0) || "؟";
}
