import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseImages } from "@/lib/utils";
import { getUploadedImagePathFromUrl, removeUploadedImage } from "@/lib/uploads";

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
      const filePath = getUploadedImagePathFromUrl(imageUrl);
      if (!filePath) continue;

      try {
        const references = await prisma.ad.count({
          where: { images: { contains: imageUrl } },
        });
        if (references === 0) await removeUploadedImage(filePath);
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
