"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// ستايل المدخلات: خط سفلي رفيع زي فورمات المجلات.
const inputClass =
  "w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";
const labelClass = "mb-1 block text-[10px] font-bold text-muted";

// فورم تسجيل الدخول. بعد النجاح بنروح للصفحة اللي المستخدم كان عايزها
// (callbackUrl) أو للرئيسية لو مفيش.
export default function LoginForm({
  callbackUrl,
  verified = false,
  initialEmail = "",
}: {
  callbackUrl: string;
  verified?: boolean;
  initialEmail?: string;
}) {
  const router = useRouter();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // لو الحساب لسه مش مفعّل بنعرض روابط تأكيد البريد.
  const [needsVerification, setNeedsVerification] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNeedsVerification(false);
    setLoading(true);

    // redirect: false يعنينا إحنا اللي نتحكم في التحويل بدل NextAuth.
    const result = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      // الحساب موجود بس البريد لسه مش متأكد.
      if (result.code === "email_not_verified") {
        setNeedsVerification(true);
        setError("لازم تأكّد بريدك الإلكتروني الأول قبل ما تسجّل الدخول.");
        return;
      }

      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      return;
    }

    // بنروح للصفحة المطلوبة وبنحدّث عشان الهيدر يقرأ الجلسة الجديدة.
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-line border-t-2 border-t-gold bg-card p-8 shadow-[0_35px_70px_-55px_rgba(33,27,20,0.8)]">
      <div className="text-center">
        <p className="font-display text-3xl font-bold leading-none text-wine">أوكليكس</p>
      </div>

      <h1 className="mt-7 text-center font-display text-2xl font-bold">سجّل دخولك إلى حسابك</h1>
      <p className="mb-6 mt-1 text-center text-[12px] text-muted">
        اكتب بياناتك للوصول لإعلاناتك والمفضلة.
      </p>

      {verified && (
        <p className="mb-5 rounded-xl border-r-2 border-gold bg-gold-soft/40 px-3 py-2.5 text-[12px] leading-5 text-ink/80">
          تم تأكيد بريدك الإلكتروني. سجّل الدخول لتكمّل.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass}>البريد الإلكتروني</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
            placeholder="example@email.com"
            dir="ltr"
          />
        </div>

        <div>
          <label className={labelClass}>كلمة المرور</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className={inputClass}
            placeholder="••••••"
            dir="ltr"
          />
        </div>

        {error && (
          <p className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">
            {error}
            {needsVerification && (
              <>
                {" "}
                <Link
                  href={`/verify?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                  className="font-bold underline decoration-gold underline-offset-4"
                >
                  أكّد بريدك
                </Link>
              </>
            )}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark disabled:opacity-60"
        >
          {loading ? "جاري الدخول..." : "دخول"}
        </button>
      </form>

      {/* حساب تجريبي جاهز — بيملأ البيانات بضغطة واحدة بدل ما تكتبها. */}
      <div className="mt-5 rounded-xl border border-dashed border-gold/60 bg-gold-soft/30 px-3 py-2.5 text-center text-[12px] leading-6 text-ink/80">
        <span className="font-bold text-wine">حساب تجريبي:</span>{" "}
        <span dir="ltr" className="font-mono text-[11px]">demo@olx.local</span>
        {" / "}
        <span dir="ltr" className="font-mono text-[11px]">123456</span>
        <button
          type="button"
          onClick={() => {
            setEmail("demo@olx.local");
            setPassword("123456");
          }}
          className="ms-1 font-bold text-wine underline decoration-gold underline-offset-4"
        >
          املأ البيانات
        </button>
      </div>

      <p className="mt-6 text-center text-[12px] text-muted">
        ليس لديك حساب؟{" "}
        <Link href="/register" className="font-bold text-wine underline decoration-gold underline-offset-4">
          سجّل الآن
        </Link>
      </p>

    </div>
  );
}
