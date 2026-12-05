"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// زرار المفضلة. بيحدّث الشكل فورًا (optimistic) وبيرجع الحالة لو الطلب فشل.
export default function FavoriteButton({
  adId,
  initialFavorited,
  showLabel = false,
}: {
  adId: string;
  initialFavorited: boolean;
  showLabel?: boolean;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  async function toggleFavorite() {
    if (loading) return;

    const nextState = !favorited;
    setFavorited(nextState);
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

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      disabled={loading}
      aria-label={favorited ? "إزالة من المفضلة" : "إضافة للمفضلة"}
      className={`inline-flex items-center justify-center gap-2 rounded-full border py-2.5 text-[12px] font-bold transition disabled:opacity-60 ${
        showLabel ? "w-full" : ""
      } ${
        favorited
          ? "border-wine bg-wine/5 text-wine"
          : "border-line bg-card text-ink/55 hover:border-wine hover:text-wine"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        strokeWidth={1.6}
        stroke="currentColor"
        className={`h-4 w-4 ${favorited ? "fill-current" : "fill-none"}`}
        aria-hidden
      >
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />
      </svg>
      {showLabel && (favorited ? "في المفضلة" : "أضف للمفضلة")}
    </button>
  );
}
