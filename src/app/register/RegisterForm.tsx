"use client";

import { useState } from "react";
import Link from "next/link";
import { CITY_GROUPS } from "@/lib/constants";
import VerifyEmailForm from "@/components/VerifyEmailForm";

// ستايل المدخلات: خط سفلي رفيع زي فورمات المجلات.
const inputClass =
  "w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";
const labelClass = "mb-1 block text-[10px] font-bold text-muted";

// فورم إنشاء حساب جديد (Client Component عشان الحالة والطلب).
export default function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // بعد نجاح التسجيل بنبدّل الفورم لخطوة إدخال رمز التحقق.
  const [step, setStep] = useState<"form" | "verify">("form");
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifyInfo, setVerifyInfo] = useState("");
  const [devCode, setDevCode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.trim().toLowerCase(),
          password,
          city,
          phone,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // لو البريد متسجل بالفعل بس لسه مش مفعّل، بنكمّل من خطوة الرمز.
        if (res.status === 429 && data.requiresVerification) {
          setVerifyEmail(data.email || email.trim().toLowerCase());
          setVerifyInfo(data.error || "");
          setStep("verify");
          return;
        }

        setError(data.error || "فشل التسجيل، جرّب تاني");
        return;
      }

      // التسجيل بيطلب تأكيد البريد برمز لمرة واحدة.
      if (data.requiresVerification) {
        setVerifyEmail(data.email || email.trim().toLowerCase());
        setVerifyInfo(data.message || "");
        setDevCode(data.devCode || "");
        setStep("verify");
        return;
      }

      setError("حصل خطأ غير متوقع، جرّب تاني.");
    } catch {
      setError("حصل خطأ في الاتصال، جرّب تاني");
    } finally {
      setLoading(false);
    }
  }

  // خطوة تأكيد البريد الإلكتروني بعد إنشاء الحساب.
  if (step === "verify") {
    return (
      <VerifyEmailForm
        initialEmail={verifyEmail}
        initialInfo={verifyInfo}
        initialDevCode={devCode}
        startCooldown
        lockEmail
        onBack={() => setStep("form")}
      />
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-line border-t-2 border-t-gold bg-card p-8 shadow-[0_35px_70px_-55px_rgba(33,27,20,0.8)]">
      <div className="text-center">
        <p className="font-display text-3xl font-bold leading-none text-wine">أوكليكس</p>
      </div>

      <h1 className="mt-7 text-center font-display text-2xl font-bold">إنشاء حساب جديد</h1>
      <p className="mb-6 mt-1 text-center text-[12px] text-muted">
        سجّل مجانًا وانشر إعلاناتك في دقائق.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass}>الاسم</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            className={inputClass}
            placeholder="اسمك الكامل"
          />
        </div>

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
            minLength={12}
            className={inputClass}
            placeholder="12 حرفًا على الأقل"
            dir="ltr"
          />
        </div>

        <div>
          <label className={labelClass}>المدينة</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={inputClass}
          >
            <option value="">اختر المدينة</option>
            {CITY_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.cities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>
            رقم الهاتف <span className="font-normal">(اختياري)</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClass}
            placeholder="01xxxxxxxxx"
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
          {loading ? "جاري التسجيل..." : "تسجيل"}
        </button>
      </form>

      <p className="mt-6 text-center text-[12px] text-muted">
        لديك حساب بالفعل؟{" "}
        <Link href="/login" className="font-bold text-wine underline decoration-gold underline-offset-4">
          سجّل الدخول
        </Link>
      </p>
    </div>
  );
}
