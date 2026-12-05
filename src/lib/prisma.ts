import { PrismaClient } from "@prisma/client";

// في وضع التطوير Next.js بيعيد تحميل الملفات باستمرار، ولو عملنا new PrismaClient()
// كل مرة هنفتح اتصالات كتير بالداتابيز. فبنحفظ النسخة في globalThis ونعيد استخدامها.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

// في الإنتاج مفيش إعادة تحميل، فمش محتاجين نخزنها في global.
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
