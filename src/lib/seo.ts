import type { Metadata } from "next";

// الدومين الرسمي للموقع. بنقراه من البيئة عشان ميتثبتش في الكود،
// وأي رابط absolute (canonical / OG / sitemap / JSON-LD) بيتبني منه.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://olxex-production.up.railway.app"
).replace(/\/+$/, "");

// بيحوّل أي مسار داخلي لرابط كامل، ويسيب الروابط الخارجية زي ما هي.
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

// اسم الموقع والوصف الافتراضي — بنستخدمهم في ميتا كل الصفحات
// عشان الشكل يبقى موحّد في نتائج البحث والسوشيال.
export const siteName = "أوكليكس";
export const siteDescription =
  "منصة إعلانات مبوبة للبيع والشراء: سيارات، عقارات، موبايلات، أثاث وأكتر — بيع واشتري اللي يليق بيك.";

// دالة موحّدة بتبني ميتا أي صفحة: العنوان والوصف والكلمات المفتاحية،
// ولينك canonical، وكروت المشاركة (Open Graph + Twitter).
// الصفحات الخاصة (حسابي/المفضلة/الدخول) بنبعتلها noIndex عشان متظهرش في جوجل.
export function buildMetadata({
  title,
  description = siteDescription,
  path,
  keywords = [],
  image,
  noIndex = false,
}: {
  title: string;
  description?: string;
  path?: string;
  keywords?: string[];
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const fullTitle = `${title} | ${siteName}`;

  return {
    title,
    description,
    keywords: [
      "إعلانات مبوبة",
      "بيع وشراء",
      "سيارات",
      "عقارات",
      "موبايلات",
      "أثاث",
      "أوكليكس",
      ...keywords,
    ],
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      locale: "ar_EG",
      siteName,
      title: fullTitle,
      description,
      ...(path ? { url: path } : {}),
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}
