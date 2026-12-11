"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// خطوات تأكيد البريد الإلكتروني (رمز التحقق لمرة واحدة).
// نفس الفورم بيستخدم في التسجيل وفي صفحة /verify لو المستخدم
// حاول يدخل بحساب لسه مش مفعّل.
const COOLDOWN_SECONDS = 60;

export default function VerifyEmailForm({
  initialEmail = "",
  initialInfo = "",
  initialDevCode = "",
  startCooldown = false,
  lockEmail = false,
  onBack,
}: {
  initialEmail?: string;
  initialInfo?: string;
  initialDevCode?: string;
  startCooldown?: boolean;
  lockEmail?: boolean;
  onBack?: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState(initialInfo);
  const [devCode, setDevCode] = useState(initialDevCode);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendIn, setResendIn] = useState(startCooldown ? COOLDOWN_SECONDS : 0);
  const [verified, setVerified] = useState(false);

  // عداد بسيط لزر إعادة الإرسال.
  useEffect(() => {
    if (resendIn <= 0) return;

    const timer = window.setInterval(() => {
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendIn]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cleanCode = code.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setError("أدخل رمز التحقق المكوّن من 6 أرقام.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: cleanCode }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "تعذر تأكيد البريد الإلكتروني، جرّب تاني.");
        return;
      }

      setVerified(true);
    } catch {
      setError("حصل خطأ في الاتصال، جرّب تاني.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resendIn > 0 || resending) return;

    setError("");
    setInfo("");
    setResending(true);

    try {
      const res = await fetch("/api/register/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "تعذر إعادة إرسال الرمز، جرّب تاني.");
        if (typeof data.retryAfter === "number" && data.retryAfter > 0) {
          setResendIn(data.retryAfter);
        }
        return;
      }

      if (data.devCode) setDevCode(data.devCode);
      setInfo(data.message || "تم إرسال رمز جديد إلى بريدك الإلكتروني.");
      setResendIn(COOLDOWN_SECONDS);
    } catch {
      setError("حصل خطأ في الاتصال، جرّب تاني.");
    } finally {
      setResending(false);
    }
  }

  // ===== شاشة النجاح =====
  if (verified) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-line border-t-2 border-t-gold bg-card p-8 text-center shadow-[0_35px_70px_-55px_rgba(33,27,20,0.8)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold/50 bg-gold-soft/60 text-wine">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-7 w-7" aria-hidden>
            <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>

        <h1 className="mt-5 font-display text-2xl font-bold text-ink">تم تأكيد بريدك الإلكتروني</h1>
        <p className="mt-1.5 text-[12.5px] leading-6 text-muted">
          حساب <span className="font-semibold text-ink/80" dir="ltr">{email || initialEmail}</span> جاهز
          للاستخدام. سجّل الدخول وابدأ تنشر إعلاناتك.
        </p>

        <Link
          href={`/login?verified=1&email=${encodeURIComponent(email || initialEmail)}`}
          className="mt-6 inline-flex w-full items-center justify-center rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark"
        >
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-line border-t-2 border-t-gold bg-card p-8 shadow-[0_35px_70px_-55px_rgba(33,27,20,0.8)]">
      <div className="text-center">
        <p className="font-display text-3xl font-bold leading-none text-wine">أوكليكس</p>
      </div>

      <h1 className="mt-7 text-center font-display text-2xl font-bold">أكّد بريدك الإلكتروني</h1>
      <p className="mb-6 mt-1 text-center text-[12px] leading-5 text-muted">
        بعتنا رمز تحقق مكوّن من 6 أرقام إلى بريدك. اكتبه تحت عشان نفعّل حسابك.
      </p>

      <form onSubmit={handleVerify} className="space-y-5">
        <div>
          <label className="mb-1 block text-[10px] font-bold text-muted">البريد الإلكتروني</label>

          {lockEmail ? (
            <p className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[13px] font-semibold text-ink" dir="ltr">
              {email || initialEmail}
            </p>
          ) : (
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none"
              placeholder="example@email.com"
              dir="ltr"
            />
          )}
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold text-muted">رمز التحقق</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-center text-[22px] font-bold tracking-[0.5em] text-wine placeholder:text-muted transition focus:border-wine focus:outline-none"
            placeholder="••••••"
            dir="ltr"
          />
        </div>

        {info && !error && (
          <p className="rounded-xl border-r-2 border-gold bg-gold-soft/40 px-3 py-2.5 text-[12px] leading-5 text-ink/80">
            {info}
          </p>
        )}

        {error && (
          <p className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">{error}</p>
        )}

        {/* في التطوير من غير SMTP بنعرض الرمز عشان التجربة تكمل */}
        {devCode && (
          <p className="rounded-xl border border-gold/50 bg-gold-soft/50 px-3 py-2.5 text-center text-[11.5px] text-ink/75">
            وضع التطوير — رمز التحقق:{" "}
            <strong className="font-bold tracking-widest text-wine" dir="ltr">{devCode}</strong>
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark disabled:opacity-60"
        >
          {loading ? "جاري التأكيد..." : "تأكيد البريد"}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px]">
        <button
          type="button"
          onClick={handleResend}
          disabled={resendIn > 0 || resending}
          className="font-bold text-wine underline decoration-gold underline-offset-4 disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
        >
          {resendIn > 0
            ? `إعادة الإرسال بعد ${resendIn.toLocaleString("ar-EG")} ثانية`
            : resending
              ? "جاري الإرسال..."
              : "إعادة إرسال الرمز"}
        </button>

        {onBack ? (
          <button type="button" onClick={onBack} className="text-muted transition hover:text-wine">
            تغيير البريد
          </button>
        ) : (
          <Link href="/register" className="text-muted transition hover:text-wine">
            إنشاء حساب جديد
          </Link>
        )}
      </div>
    </div>
  );
}
