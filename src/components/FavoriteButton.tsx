"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// زرار المفضلة. بيحدّث الشكل فورًا (optimistic) وبيرجع الحالة لو الطلب فشل.
// variant="icon" بيطلع قلب دائري فوق صورة الإعلان زي دوبيزل.
export default function FavoriteButton({
  adId,
  initialFavorited,
  showLabel = false,
  variant = "pill",
}: {
  adId: string;
  initialFavorited: boolean;
  showLabel?: boolean;
  variant?: "pill" | "icon";
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);
  const [popping, setPopping] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // بنشيل كلاس النبضة بعد ما تخلص
  useEffect(() => {
    if (!popping) return;
    const timer = setTimeout(() => setPopping(false), 340);
    return () => clearTimeout(timer);
  }, [popping]);

  async function toggleFavorite() {
    if (loading) return;

    const nextState = !favorited;
    setFavorited(nextState);
    setPopping(nextState);
    setLoading(true);

    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adId }),
      });

      // مش مسجّل دخول؟ نوديه للدخول ونرجّعه لنفس الصفحة.
      if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
        return;
      }

      if (!res.ok) throw new Error("فشل تحديث المفضلة");

      const data = (await res.json()) as { favorited: boolean };
      setFavorited(data.favorited);
      router.refresh();
    } catch {
      setFavorited(!nextState);
    } finally {
      setLoading(false);
    }
  }

  const heart = (
    <svg
      viewBox="0 0 24 24"
      strokeWidth={1.7}
      stroke="currentColor"
      className={`${variant === "icon" ? "h-[18px] w-[18px]" : "h-4 w-4"} ${
        favorited ? "fill-current" : "fill-none"
      } ${popping ? "heart-pop" : ""}`}
      aria-hidden
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggleFavorite}
        disabled={loading}
        aria-label={favorited ? "إزالة من المفضلة" : "إضافة للمفضلة"}
        aria-pressed={favorited}
        className={`grid h-9 w-9 place-items-center rounded-full border border-line/80 bg-card/95 shadow-sm backdrop-blur transition hover:scale-105 hover:border-wine/50 disabled:opacity-70 ${
          favorited ? "text-wine" : "text-ink/55"
        }`}
      >
        {heart}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      disabled={loading}
      aria-label={favorited ? "إزالة من المفضلة" : "إضافة للمفضلة"}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border py-2.5 text-[12px] font-bold transition disabled:opacity-60 ${
        showLabel ? "w-full" : ""
      } ${
        favorited
          ? "border-wine bg-wine/5 text-wine"
          : "border-line bg-card text-ink/55 hover:border-wine hover:text-wine"
      }`}
    >
      {heart}
      {showLabel && (favorited ? "في المفضلة" : "أضف للمفضلة")}
    </button>
  );
}
