import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import VerifyEmailForm from "@/components/VerifyEmailForm";

// صفحة تأكيد البريد: بيوصلها المستخدم من رسالة التحقق أو لو حاول
// يسجل دخول بحساب لسه مش مفعّل.
export const metadata: Metadata = buildMetadata({
  title: "تأكيد البريد الإلكتروني",
  description: "أكّد بريدك الإلكتروني على أوكليكس برمز التحقق لتفعيل حسابك.",
  path: "/verify",
  noIndex: true,
});

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  const initialEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center justify-center px-5 py-14">
      <VerifyEmailForm initialEmail={initialEmail} lockEmail={Boolean(initialEmail)} />

      <p className="mt-7 text-center text-[11px] text-muted">
        الحساب مفعّل بالفعل؟{" "}
        <Link href="/login" className="font-bold text-wine underline decoration-gold underline-offset-4">
          سجّل الدخول
        </Link>
      </p>
    </div>
  );
}
