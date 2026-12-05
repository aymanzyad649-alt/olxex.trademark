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
export default function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    // redirect: false يعنينا إحنا اللي نتحكم في التحويل بدل NextAuth.
    const result = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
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
        <p className="mt-1.5 text-[8px] font-semibold tracking-[0.32em] text-gold" dir="ltr">
          MARKETPLACE
        </p>
      </div>

      <h1 className="mt-7 text-center font-display text-2xl font-bold">أهلاً بيك تاني</h1>
      <p className="mb-6 mt-1 text-center text-[12px] text-muted">
        سجّل دخولك وكمّل من حيث ما وقفت.
      </p>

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
          <p className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark disabled:opacity-60"
        >
          {loading ? "جاري الدخول..." : "دخول"}
        </button>
      </form>

      <p className="mt-6 text-center text-[12px] text-muted">
        ليس لديك حساب؟{" "}
        <Link href="/register" className="font-bold text-wine underline decoration-gold underline-offset-4">
          سجّل الآن
        </Link>
      </p>

      {/* بيانات الحساب التجريبي اللي بيتزرع مع المشروع */}
      <div className="mt-6 rounded-xl border border-line bg-sand/50 p-3 text-center text-[10.5px] text-muted">
        <p>حساب تجريبي</p>
        <p className="mt-1 font-semibold text-ink/70" dir="ltr">
          demo@olx.local · 123456
        </p>
      </div>
    </div>
  );
}
