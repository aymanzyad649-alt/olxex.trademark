"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// زرار حذف الإعلان (في لوحة الحساب فقط). السيرفر بيتأكد إنك صاحب الإعلان.
export default function DeleteAdButton({ adId }: { adId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    const confirmed = window.confirm("متأكد إنك عايز تحذف الإعلان ده؟ الخطوة دي مش بترجع.");
    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/ads/${adId}`, { method: "DELETE" });
      const data: { error?: string; warning?: string } = await res.json();

      if (!res.ok) {
        alert(data.error ?? "مش قادر أحذف الإعلان");
        return;
      }

      if (data.warning) alert(data.warning);
      router.refresh();
    } catch {
      alert("حصل خطأ في الاتصال، جرّب تاني");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className="text-[11px] text-muted underline decoration-transparent underline-offset-4 transition hover:text-danger hover:decoration-danger disabled:opacity-60"
    >
      {loading ? "جاري الحذف..." : "حذف"}
    </button>
  );
}
