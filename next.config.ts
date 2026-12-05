import type { NextConfig } from "next";

// إعدادات Next.js بتاعة المشروع.
// ملاحظة مهمة: المشروع كان مفعّل فيه cacheComponents، بس الخاصية دي بتجبر أي قراءة
// من الداتابيز أو السيشن إنها تكون جوه <Suspense> وبتزوّد تعقيد كبير على مشروع
// بالحجم ده. شيلناها عشان كل صفحة تتعامل مع بياناتها بشكل مباشر وبساطة.
const nextConfig: NextConfig = {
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
