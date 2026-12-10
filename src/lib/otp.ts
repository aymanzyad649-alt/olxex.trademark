import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "./prisma";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

function getOtpSecret(): string {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (secret && secret.length >= 32) return secret;

  if (process.env.NODE_ENV !== "production") {
    return "local-dev-otp-secret-do-not-use-in-production-32chars";
  }

  throw new Error("AUTH_SECRET is required to sign verification codes in production.");
}

export function generateOtpCode(): string {
  return String(randomInt(100000, 1_000_000));
}

export function hashOtpCode(email: string, code: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  return createHmac("sha256", getOtpSecret())
    .update(`${normalizedEmail}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(email: string, code: string, expectedHash: string): boolean {
  const actualHash = hashOtpCode(email, code);
  const actualBuf = Buffer.from(actualHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

// إنشاء كود تحقق جديد لمرة واحدة وإبطال أي أكواد قديمة غير مستخدمة لنفس المستخدم.
export async function issueEmailOtp(userId: string, email: string): Promise<{ code: string; recordId: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateOtpCode();
  const codeHash = hashOtpCode(normalizedEmail, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  const record = await prisma.$transaction(async (tx) => {
    await tx.emailVerificationCode.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    return tx.emailVerificationCode.create({
      data: {
        userId,
        email: normalizedEmail,
        codeHash,
        expiresAt,
      },
      select: { id: true },
    });
  });

  return { code, recordId: record.id };
}
