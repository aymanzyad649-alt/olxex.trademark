import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { EmailConfigurationError, isEmailConfigured, sendVerificationOtpEmail } from "@/lib/email";
import { issueEmailOtp, OTP_RESEND_COOLDOWN_SECONDS } from "@/lib/otp";

// قواعد التحقق من بيانات التسجيل. بنستخدم zod عشان الرسائل
// تكون واضحة ونعرف نرجّع خطأ محدد للمستخدم.
const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(60),
  email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(12, "كلمة المرور لازم 12 حرفًا على الأقل").max(100),
  city: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
});

// POST /api/register — بدء التسجيل وإرسال رمز تحقق لمرة واحدة على البريد الإلكتروني.
export async function POST(request: Request) {
  const rateLimitResponse = await enforceRateLimit(request, {
    name: "register-ip",
    limit: 5,
    window: "1 h",
    identity: getClientIp(request),
  });
  if (rateLimitResponse) return rateLimitResponse;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "بيانات الطلب غير صالحة." }, { status: 400 });
    }
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "البيانات غير صحيحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { name, email, password, city, phone } = parsed.data;

    const emailRateLimit = await enforceRateLimit(request, {
      name: "register-email",
      limit: 5,
      window: "1 h",
      identity: email,
    });
    if (emailRateLimit) return emailRateLimit;

    // نتأكد إن الإيميل مش مستخدم ومفعّل قبل كده.
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser?.emailVerified) {
      return NextResponse.json({ error: "البريد مستخدم بالفعل" }, { status: 409 });
    }

    // لو فيه محاولة تسجيل قديمة غير مفعّلة لنفس البريد، نتحقق من مهلة إعادة الإرسال.
    if (existingUser && !existingUser.emailVerified) {
      const latestCode = await prisma.emailVerificationCode.findFirst({
        where: { userId: existingUser.id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });

      if (latestCode) {
        const elapsedSeconds = Math.floor((Date.now() - latestCode.createdAt.getTime()) / 1000);
        if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
          const waitSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
          return NextResponse.json(
            {
              error: `انتظر ${waitSeconds} ثانية قبل طلب رمز تحقق جديد.`,
              requiresVerification: true,
              email,
            },
            { status: 429 },
          );
        }
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const createdNewUser = !existingUser;

    const user = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            name,
            password: hashedPassword,
            city: city || null,
            phone: phone || null,
          },
        })
      : await prisma.user.create({
          data: {
            name,
            email,
            password: hashedPassword,
            city: city || null,
            phone: phone || null,
            emailVerified: null,
          },
        });

    const { code, recordId } = await issueEmailOtp(user.id, user.email);

    try {
      await sendVerificationOtpEmail({
        to: user.email,
        name: user.name,
        code,
      });
    } catch (mailError) {
      await prisma.emailVerificationCode.delete({ where: { id: recordId } }).catch(() => {});
      if (createdNewUser) {
        await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
      }

      if (mailError instanceof EmailConfigurationError) {
        return NextResponse.json({ error: mailError.message }, { status: 503 });
      }

      console.error("POST /api/register mail failure:", mailError);
      return NextResponse.json(
        { error: "تعذر إرسال رمز التحقق إلى بريدك الإلكتروني؛ تأكد من صحة البريد وحاول مرة أخرى." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        requiresVerification: true,
        message: "تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني.",
        // في التطوير من غير SMTP بنعرض الرمز في الواجهة عشان التجربة تكمل.
        ...(process.env.NODE_ENV !== "production" && !isEmailConfigured()
          ? { devCode: code }
          : {}),
      },
      { status: createdNewUser ? 201 : 200 },
    );
  } catch (error) {
    console.error("POST /api/register:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
