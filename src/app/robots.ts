import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard/",
        "/favorites/",
        "/ads/new",
        "/ads/*/edit",
        "/login",
        "/register",
        "/api/",
        "/_next/",
        "/static/",
      ],
    },
    sitemap: "https://nolx.up.railway.app/sitemap.xml",
  };
}