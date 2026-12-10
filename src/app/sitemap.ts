import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // كل الإعلانات المنشورة، الأحدث تعديلًا الأول.
  const ads = await prisma.ad.findMany({
    select: { id: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });

  // آخر تعديل حقيقي في المحتوى. بنستخدمه للصفحات الثابتة بدل new Date()
  // اللي بيخلّي جوجل يفتكر إن كل صفحة بتتغير مع كل طلب.
  const lastContentUpdate = ads[0]?.updatedAt ?? new Date();

  // الصفحة الرئيسية
  const home = {
    url: siteUrl,
    lastModified: lastContentUpdate,
    changeFrequency: "daily" as const,
    priority: 1,
  };

  // صفحة كل الإعلانات (بدون فلترة)
  const allAdsPage = {
    url: `${siteUrl}/ads`,
    lastModified: lastContentUpdate,
    changeFrequency: "daily" as const,
    priority: 0.9,
  };

  // صفحات الإعلانات الفردية
  const adUrls = ads.map((ad) => ({
    url: `${siteUrl}/ads/${ad.id}`,
    lastModified: ad.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // روابط الفلاتر (category/city/q) بتعمل canonical لـ /ads،
  // فمش بنحطها هنا عشان مانبعتش لجوجل صفحات بديلة بنفسنا.
  return [home, allAdsPage, ...adUrls];
}
