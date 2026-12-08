import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

// بنتحقق إن الطلب فيه adId صحيح.
const bodySchema = z.object({
  adId: z.string().min(1),
});

// POST /api/favorites — إضافة الإعلان للمفضلة أو إزالته (toggle).
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "لازم تسجل دخول الأول" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(request, {
    name: "favorite-toggle-user",
    limit: 60,
    window: "1 m",
    identity: session.user.id,
  });
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "طلب غير صحيح" }, { status: 400 });
    }

    const { adId } = parsed.data;

    // لازم الإعلان يكون موجود قبل ما نضيفه للمفضلة.
    const ad = await prisma.ad.findUnique({ where: { id: adId }, select: { id: true } });
    if (!ad) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }

    // بنشوف هل الإعلان محفوظ قبل كده ولا لأ.
    const existing = await prisma.favorite.findUnique({
      where: { userId_adId: { userId: session.user.id, adId } },
    });

    if (existing) {
      // موجود؟ يبقى المستخدم عايز يشيله.
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ favorited: false });
    }

    // مش موجود؟ نضيفه.
    await prisma.favorite.create({
      data: { userId: session.user.id, adId },
    });

    return NextResponse.json({ favorited: true });
  } catch (error) {
    console.error("POST /api/favorites:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
