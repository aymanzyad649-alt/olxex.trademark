import { handlers } from "@/lib/auth";
import { enforceRateLimit, getClientIp, getCredentialEmail } from "@/lib/rate-limit";
import { NextRequest } from "next/server";

// NextAuth محتاج مسار API ثابت بيستقبل كل طلبات المصادقة
// (تسجيل الدخول، الخروج، قراءة الجلسة...). السطرين دول بيربطوا المسار بيه.
export const GET = handlers.GET;

export async function POST(request: NextRequest) {
  if (new URL(request.url).pathname.endsWith("/callback/credentials")) {
    const ipLimit = await enforceRateLimit(request, {
      name: "credentials-ip",
      limit: 20,
      window: "15 m",
      identity: getClientIp(request),
    });
    if (ipLimit) return ipLimit;

    const email = await getCredentialEmail(request);
    if (email) {
      const emailLimit = await enforceRateLimit(request, {
        name: "credentials-email",
        limit: 10,
        window: "15 m",
        identity: email,
      });
      if (emailLimit) return emailLimit;
    }
  }

  return handlers.POST(request);
}
