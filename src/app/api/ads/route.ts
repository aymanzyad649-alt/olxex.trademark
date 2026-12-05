import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_AD_IMAGES } from "@/lib/constants";

// قواعد التحقق من بيانات الإعلان. zod بيتأكد من الشكل والطول
// قبل ما نوصل للداتابيز، فمبنخزّنش بيانات ناقصة أو غريبة.
const adSchema = z.object({
  title: z.string().trim().min(5, "العنوان قصير").max(100, "العنوان طويل"),
  description: z.string().trim().min(10, "الوصف قصير").max(2000, "الوصف طويل"),
  price: z.coerce.number().min(0, "السعر لازم يكون موجب").max(1_000_000_000),
  city: z.string().trim().min(1, "اختر المدينة"),
  categoryId: z.string().min(1, "اختر التصنيف"),
  images: z.array(z.string().url("رابط صورة غير صحيح")).max(MAX_AD_IMAGES).default([]),
});

// POST /api/ads — إنشاء إعلان جديد.
export async function POST(request: Request) {
  // لازم يكون مسجّل دخول، وبناخد الـ id من الجلسة مش من العميل.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "لازم تسجل دخول الأول" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // safeParse بترجّع نتيجة من غير ما ترمي exception.
    const parsed = adSchema.safeParse(body);
    if (!parsed.success) {
      // أول رسالة خطأ من zod بنعرضها للمستخدم.
      const firstError = parsed.error.issues[0]?.message ?? "البيانات غير صحيحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { title, description, price, city, categoryId, images } = parsed.data;

    // نتأكد إن التصنيف موجود فعلاً قبل ما نربط الإعلان بيه.
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json({ error: "التصنيف غير موجود" }, { status: 400 });
    }

    const ad = await prisma.ad.create({
      data: {
        title,
        description,
        price,
        city,
        categoryId,
        userId: session.user.id,
        // بنخزّن الصور كـ JSON string لأن SQLite مفيهاش نوع array.
        images: JSON.stringify(images),
      },
    });

    return NextResponse.json({ id: ad.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ads:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
