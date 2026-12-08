import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE_URL = "https://olxex-production.up.railway.app";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // الجلب من الداتابيز: الإعلانات الموجودة + التصنيفات
  const [ads, categories] = await Promise.all([
    prisma.ad.findMany({
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.category.findMany({
      select: { slug: true },
    }),
  ]);

  // الصفحة الرئيسية
  const home = {
    url: BASE_URL,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 1,
  };

  // صفحات الإعلانات الفردية
  const adUrls = ads.map((ad) => ({
    url: `${BASE_URL}/ads/${ad.id}`,
    lastModified: ad.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // صفحات التصنيفات (فلترة الإعلانات لكل قسم)
  const categoryUrls = categories.map((category) => ({
    url: `${BASE_URL}/ads?category=${category.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  // صفحة كل الإعلانات (بدون فلترة)
  const allAdsPage = {
    url: `${BASE_URL}/ads`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.9,
  };

  return [home, allAdsPage, ...categoryUrls, ...adUrls];
}