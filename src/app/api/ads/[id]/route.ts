import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseImages } from "@/lib/utils";
import { getUploadedImageKeyFromUrl, removeUploadedImage } from "@/lib/uploads";
import { enforceRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const editAdSchema = z.object({
  title: z.string().trim().min(5, "العنوان قصير").max(100, "العنوان طويل"),
  description: z.string().trim().min(10, "الوصف قصير").max(2000, "الوصف طويل"),
  price: z.coerce.number().min(0, "السعر لازم يكون موجب").max(1_000_000_000),
  city: z.string().trim().min(1, "اختر المدينة"),
  categoryId: z.string().min(1, "اختر التصنيف"),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "لازم تسجل دخول الأول" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(request, {
    name: "ad-edit-user",
    limit: 10,
    window: "1 h",
    identity: session.user.id,
  });
  if (rateLimitResponse) return rateLimitResponse;

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 16 * 1024) {
    return NextResponse.json({ error: "بيانات الإعلان أكبر من المسموح" }, { status: 413 });
  }

  try {
    const { id } = await params;
    const existingAd = await prisma.ad.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!existingAd) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }
    if (existingAd.userId !== session.user.id) {
      return NextResponse.json({ error: "مش مسموح تعدّل الإعلان ده" }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "بيانات الإعلان غير صحيحة" }, { status: 400 });
    }
    const parsed = editAdSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "البيانات غير صحيحة" },
        { status: 400 },
      );
    }

    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json({ error: "التصنيف غير موجود" }, { status: 400 });
    }

    const updated = await prisma.ad.updateMany({
      where: { id, userId: session.user.id },
      data: parsed.data,
    });
    if (updated.count === 0) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ id });
  } catch (error) {
    console.error("PATCH /api/ads/[id]:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}

// DELETE /api/ads/[id] — حذف إعلان.
// الـ params بقت Promise في Next 16، فبنستناها الأول.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "لازم تسجل دخول الأول" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(_request, {
    name: "ad-delete-user",
    limit: 10,
    window: "1 h",
    identity: session.user.id,
  });
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { id } = await params;

    // بنجيب صاحب الإعلان بس عشان نتأكد من الصلاحية.
    const ad = await prisma.ad.findUnique({
      where: { id },
      select: { userId: true, images: true },
    });

    if (!ad) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }

    // مينفعش أي مستخدم يحذف إعلان حد تاني.
    if (ad.userId !== session.user.id) {
      return NextResponse.json({ error: "مش مسموح تحذف الإعلان ده" }, { status: 403 });
    }

    const uploadedImages = [...new Set(parseImages(ad.images))];
    await prisma.ad.delete({ where: { id } });

    let cleanupWarning = false;
    for (const imageUrl of uploadedImages) {
      const key = getUploadedImageKeyFromUrl(imageUrl);
      if (!key) continue;

      try {
        const references = await prisma.ad.count({
          where: { images: { contains: imageUrl } },
        });
        if (references === 0) await removeUploadedImage(key);
      } catch (error) {
        console.error(`Failed to clean up uploaded image ${imageUrl}:`, error);
        cleanupWarning = true;
      }
    }

    return NextResponse.json({
      ok: true,
      ...(cleanupWarning && { warning: "تم حذف الإعلان، لكن تعذر حذف بعض الصور من مساحة التخزين." }),
    });
  } catch (error) {
    console.error("DELETE /api/ads/[id]:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
