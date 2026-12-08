import type { NextConfig } from "next";

// إعدادات Next.js بتاعة المشروع.
// ملاحظة مهمة: المشروع كان مفعّل فيه cacheComponents، بس الخاصية دي بتجبر أي قراءة
// من الداتابيز أو السيشن إنها تكون جوه <Suspense> وبتزوّد تعقيد كبير على مشروع
// بالحجم ده. شيلناها عشان كل صفحة تتعامل مع بياناتها بشكل مباشر وبساطة.
const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  turbopack: {
    rules: {
      // Tailwind v4 محتاج الـ loader ده عشان يشتغل مع Turbopack.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
