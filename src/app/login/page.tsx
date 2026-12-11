import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { getSafeCallbackUrl } from "@/lib/safe-callback-url";
import LoginForm from "./LoginForm";

export const metadata: Metadata = buildMetadata({
  title: "تسجيل الدخول",
  description: "سجّل دخولك على أوكليكس وكمّل بيع وشراء من حيث ما وقفت.",
  noIndex: true,
});

// الصفحة دي Server Component صغيرة وظيفتها تقرأ callbackUrl من الرابط
// (الصفحة اللي المستخدم كان عايزها) وتسلمها للفورم. الفورم نفسه Client Component.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; verified?: string; email?: string }>;
}) {
  const { callbackUrl, verified, email } = await searchParams;

  const safeCallbackUrl = getSafeCallbackUrl(callbackUrl);

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center justify-center px-5 py-14">
      <LoginForm
        callbackUrl={safeCallbackUrl}
        verified={verified === "1"}
        initialEmail={typeof email === "string" ? email.trim().toLowerCase() : ""}
      />

      <p className="mt-7 text-center text-[11px] text-muted">
        بتدور على حاجة؟{" "}
        <Link href="/ads" className="font-bold text-wine underline decoration-gold underline-offset-4">
          تصفّح الإعلانات من غير حساب
        </Link>
      </p>
    </div>
  );
}
