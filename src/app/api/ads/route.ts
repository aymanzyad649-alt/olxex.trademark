import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_AD_IMAGES, MAX_AD_IMAGE_SIZE } from "@/lib/constants";
import { removeUploadedImage, saveUploadedImage, UploadValidationError } from "@/lib/uploads";
import { enforceRateLimit } from "@/lib/rate-limit";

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

const maxRequestSize = MAX_AD_IMAGES * MAX_AD_IMAGE_SIZE + 128 * 1024;

// POST /api/ads — إنشاء إعلان جديد.
export async function POST(request: Request) {
  // لازم يكون مسجّل دخول، وبناخد الـ id من الجلسة مش من العميل.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "لازم تسجل دخول الأول" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(request, {
    name: "ad-create-user",
    limit: 10,
    window: "1 h",
    identity: session.user.id,
  });
  if (rateLimitResponse) return rateLimitResponse;

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestSize) {
    return NextResponse.json({ error: "حجم الصور أكبر من المسموح" }, { status: 413 });
  }

  let body: unknown;
  let files: File[] = [];

  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return NextResponse.json({ error: "بيانات الصور غير صالحة" }, { status: 400 });
      }
      const rawImages = formData.get("images");
      let images: unknown = [];

      if (typeof rawImages === "string" && rawImages.length > 0) {
        try {
          images = JSON.parse(rawImages);
        } catch {
          return NextResponse.json({ error: "قائمة روابط الصور غير صحيحة" }, { status: 400 });
        }
      }

      const fileEntries = formData.getAll("files");
      files = [];
      for (const entry of fileEntries) {
        if (typeof entry === "string") {
          return NextResponse.json({ error: "ملف صورة غير صالح" }, { status: 400 });
        }
        files.push(entry);
      }

      body = {
        title: formData.get("title"),
        description: formData.get("description"),
        price: formData.get("price"),
        city: formData.get("city"),
        categoryId: formData.get("categoryId"),
        images,
      };
    } else {
      try {
        body = await request.json();
      } catch {
        return NextResponse.json({ error: "بيانات الإعلان غير صحيحة" }, { status: 400 });
      }
    }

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

    if (images.length + files.length > MAX_AD_IMAGES) {
      return NextResponse.json(
        { error: `أقصى عدد صور ${MAX_AD_IMAGES} صور` },
        { status: 400 },
      );
    }

    const uploaded: { path: string; url: string }[] = [];
    try {
      for (const file of files) uploaded.push(await saveUploadedImage(file));

      const ad = await prisma.ad.create({
        data: {
          title,
          description,
          price,
          city,
          categoryId,
          userId: session.user.id,
          images: JSON.stringify([...images, ...uploaded.map((image) => image.url)]),
        },
      });

      return NextResponse.json({ id: ad.id }, { status: 201 });
    } catch (error) {
      const cleanup = await Promise.allSettled(uploaded.map((image) => removeUploadedImage(image.path)));
      cleanup.forEach((result) => {
        if (result.status === "rejected") console.error("Failed to remove an incomplete ad upload:", result.reason);
      });
      if (error instanceof UploadValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }
  } catch (error) {
    console.error("POST /api/ads:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
