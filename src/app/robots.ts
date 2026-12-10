import { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// ملف robots: بنسمح بالزحف لكل المحتوى العام، وبنمنع بس المسارات
// اللي ملهاش لازمة تتزحف (الـ API والصفحات المحمية اللي بتحوّل للدخول).
// ملحوظة مهمة: ممنوع نمنع /_next/ — ده مكان ملفات CSS/JS اللي جوجل
// محتاجها عشان يرندر الصفحة، ومنعه بيكسر الفهرسة والرندر.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard",
        "/favorites",
        "/ads/new",
        "/ads/*/edit",
        "/login",
        "/register",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
