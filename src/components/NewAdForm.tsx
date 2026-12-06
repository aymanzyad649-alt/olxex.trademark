"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CITIES, MAX_AD_IMAGES } from "@/lib/constants";

type Category = { id: string; name: string; icon: string };

// ستايل الفورم على طريقة المجلات: خط سفلي رفيع للمدخلات، ومساحات مريحة.
const inputClass =
  "w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";

// الـ textarea محتاجة إطار كامل عشان تبان كمساحة كتابة.
const areaClass =
  "w-full rounded-2xl border border-line bg-card p-3 text-[13px] leading-7 text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";

const labelClass = "mb-1.5 block text-[10px] font-bold text-muted";

// فورم إضافة إعلان جديد.
export default function NewAdForm({ categories }: { categories: Category[] }) {
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    categoryId: categories[0]?.id ?? "",
    city: "",
    images: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // دالة مساعدة لتحديث أي حقل.
  function update(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    // كل سطر في مربع الصور = رابط صورة.
    const imageList = form.images
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (imageList.length > MAX_AD_IMAGES) {
      setError(`أقصى عدد صور ${MAX_AD_IMAGES} صور`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          price: Number(form.price),
          city: form.city,
          categoryId: form.categoryId,
          images: imageList,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "مش قادر أنشر الإعلان، راجع البيانات");
        return;
      }

      router.push(`/ads/${data.id}`);
      router.refresh();
    } catch {
      setError("حصل خطأ في الاتصال، جرّب تاني");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className={labelClass}>عنوان الإعلان</label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          placeholder="مثال: آيفون 15 برو - 256 جيجا"
          required
          minLength={5}
          maxLength={100}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>الوصف</label>
        <textarea
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          placeholder="اكتب تفاصيل الحالة، الملحقات، وسبب البيع..."
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          className={areaClass}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass}>السعر (ر.س)</label>
          <input
            type="number"
            value={form.price}
            onChange={(e) => update("price", e.target.value)}
            placeholder="0 لو السعر على السؤال"
            min={0}
            step="any"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>القسم</label>
          <select
            value={form.categoryId}
            onChange={(e) => update("categoryId", e.target.value)}
            required
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>المدينة</label>
        <select
          value={form.city}
          onChange={(e) => update("city", e.target.value)}
          required
          className={inputClass}
        >
          <option value="">اختر المدينة</option>
          {CITIES.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>
          روابط الصور <span className="font-normal">(اختياري)</span>
        </label>
        <textarea
          value={form.images}
          onChange={(e) => update("images", e.target.value)}
          placeholder={"حط كل رابط صورة في سطر لوحده\nhttps://example.com/image1.jpg"}
          rows={3}
          className={areaClass}
        />
        <p className="mt-1.5 text-[10.5px] text-muted">
          لينك واحد في كل سطر، بحد أقصى {MAX_AD_IMAGES} صور.
        </p>
      </div>

      {error && (
        <p className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark disabled:opacity-60"
      >
        {loading ? "جاري النشر..." : "نشر الإعلان"}
      </button>
    </form>
  );
}
