import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

// قواعد التحقق من بيانات التسجيل. بنستخدم zod عشان الرسائل
// تكون واضحة ونعرف نرجّع خطأ محدد للمستخدم.
const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(60),
  email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(12, "كلمة المرور لازم 12 حرفًا على الأقل").max(100),
  city: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
});

// POST /api/register — إنشاء حساب جديد.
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

    // نتأكد إن الإيميل مش مستخدم قبل كده.
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "البريد مستخدم بالفعل" }, { status: 409 });
    }

    // بنهشّ الباسورد قبل التخزين. رقم 10 هو عدد مرات التشفير (cost).
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        // الحقول الاختيارية بنخزّنها null لو فاضية.
        city: city || null,
        phone: phone || null,
      },
    });

    // مش بنرجّع الباسورد ولا الهاش في الرد.
    return NextResponse.json(
      { id: user.id, name: user.name, email: user.email },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/register:", error);
    return NextResponse.json({ error: "حصل خطأ في الخادم" }, { status: 500 });
  }
}
