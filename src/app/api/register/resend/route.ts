import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { EmailConfigurationError, isEmailConfigured, sendVerificationOtpEmail } from "@/lib/email";
import { issueEmailOtp, OTP_RESEND_COOLDOWN_SECONDS } from "@/lib/otp";

const resendSchema = z.object({
  email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
});

// POST /api/register/resend — إعادة إرسال رمز تحقق جديد لمرة واحدة.
export async function POST(request: Request) {
  const ipLimit = await enforceRateLimit(request, {
    name: "resend-otp-ip",
    limit: 5,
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

    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "البريد الإلكتروني غير صحيح";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { email } = parsed.data;

    const emailLimit = await enforceRateLimit(request, {
      name: "resend-otp-email",
      limit: 3,
      window: "15 m",
      identity: email,
    });
    if (emailLimit) return emailLimit;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, emailVerified: true },
    });

    if (!user) {
      return NextResponse.json({ error: "لم يتم العثور على طلب تسجيل لهذا البريد." }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ error: "هذا الحساب مفعّل بالفعل، يمكنك تسجيل الدخول." }, { status: 400 });
    }

    const latestCode = await prisma.emailVerificationCode.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    if (latestCode) {
      const elapsedSeconds = Math.floor((Date.now() - latestCode.createdAt.getTime()) / 1000);
      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        const waitSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        return NextResponse.json(
          { error: `انتظر ${waitSeconds} ثانية قبل إعادة إرسال الرمز.`, retryAfter: waitSeconds },
          { status: 429 },
        );
      }
    }

    const { code, recordId } = await issueEmailOtp(user.id, user.email);

    try {
      await sendVerificationOtpEmail({
        to: user.email,
        name: user.name,
        code,
      });
    } catch (mailError) {
      await prisma.emailVerificationCode.delete({ where: { id: recordId } }).catch(() => {});

      if (mailError instanceof EmailConfigurationError) {
        return NextResponse.json({ error: mailError.message }, { status: 503 });
      }

      console.error("POST /api/register/resend mail failure:", mailError);
      return NextResponse.json(
        { error: "تعذر إرسال رمز التحقق إلى بريدك الإلكتروني؛ حاول مرة أخرى." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      sent: true,
      message: "تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني.",
      ...(process.env.NODE_ENV !== "production" && !isEmailConfigured() ? { devCode: code } : {}),
    });
  } catch (error) {
    console.error("POST /api/register/resend:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
