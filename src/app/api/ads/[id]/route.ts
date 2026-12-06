import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      select: { userId: true },
    });

    if (!ad) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }

    // مينفعش أي مستخدم يحذف إعلان حد تاني.
    if (ad.userId !== session.user.id) {
      return NextResponse.json({ error: "مش مسموح تحذف الإعلان ده" }, { status: 403 });
    }

    await prisma.ad.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/ads/[id]:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
