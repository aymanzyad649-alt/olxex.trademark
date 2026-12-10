import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { OTP_MAX_ATTEMPTS, verifyOtpHash } from "@/lib/otp";

const verifySchema = z.object({
  email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "أدخل رمز التحقق المكون من 6 أرقام"),
});

// POST /api/register/verify — تأكيد البريد الإلكتروني برمز التحقق لمرة واحدة.
export async function POST(request: Request) {
  const ipLimit = await enforceRateLimit(request, {
    name: "verify-otp-ip",
    limit: 15,
    window: "15 m",
    identity: getClientIp(request),
  });
  if (ipLimit) return ipLimit;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "بيانات الطلب غير صالحة." }, { status: 400 });
    }

    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "البيانات غير صحيحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { email, code } = parsed.data;

    const emailLimit = await enforceRateLimit(request, {
      name: "verify-otp-email",
      limit: 10,
      window: "15 m",
      identity: email,
    });
    if (emailLimit) return emailLimit;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true },
    });

    if (!user) {
      return NextResponse.json({ error: "رمز التحقق غير صحيح أو منتهي الصلاحية." }, { status: 400 });
    }

    if (user.emailVerified) {
      return NextResponse.json({
        verified: true,
        alreadyVerified: true,
        message: "تم تأكيد البريد الإلكتروني بالفعل، يمكنك تسجيل الدخول الآن.",
      });
    }

    const record = await prisma.emailVerificationCode.findFirst({
      where: { userId: user.id, consumedAt: null },
      orderBy: { createdAt: "desc" },
    });

    if (!record || record.expiresAt <= new Date() || record.attempts >= OTP_MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "انتهت صلاحية رمز التحقق أو تم استنفاد المحاولات؛ اطلب رمزًا جديدًا." },
        { status: 400 },
      );
    }

    if (!verifyOtpHash(email, code, record.codeHash)) {
      await prisma.emailVerificationCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json({ error: "رمز التحقق غير صحيح." }, { status: 400 });
    }

    const consumed = await prisma.$transaction(async (tx) => {
      const claim = await tx.emailVerificationCode.updateMany({
        where: { id: record.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      if (claim.count !== 1) return false;

      await tx.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      });
      return true;
    });

    if (!consumed) {
      return NextResponse.json({ error: "تم استخدام هذا الرمز مسبقًا؛ اطلب رمزًا جديدًا." }, { status: 400 });
    }

    return NextResponse.json({
      verified: true,
      message: "تم تأكيد بريدك الإلكتروني بنجاح، يمكنك تسجيل الدخول الآن.",
    });
  } catch (error) {
    console.error("POST /api/register/verify:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
