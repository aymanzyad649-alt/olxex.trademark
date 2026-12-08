"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CITY_GROUPS } from "@/lib/constants";

type Category = { id: string; name: string };
type EditableAd = {
  id: string;
  title: string;
  description: string;
  price: number;
  city: string;
  categoryId: string;
};

const inputClass =
  "w-full border-0 border-b border-line bg-transparent px-0 py-2.5 text-[13px] text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";
const areaClass =
  "w-full rounded-2xl border border-line bg-card p-3 text-[13px] leading-7 text-ink placeholder:text-muted transition focus:border-wine focus:outline-none";
const labelClass = "mb-1.5 block text-[10px] font-bold text-muted";

export default function EditAdForm({
  ad,
  categories,
}: {
  ad: EditableAd;
  categories: Category[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: ad.title,
    description: ad.description,
    price: String(ad.price),
    categoryId: ad.categoryId,
    city: ad.city,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/api/ads/${ad.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "مش قادر أحفظ التعديلات");
        return;
      }

      router.push(`/ads/${ad.id}`);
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
        <label htmlFor="edit-ad-title" className={labelClass}>عنوان الإعلان</label>
        <input
          id="edit-ad-title"
          value={form.title}
          onChange={(event) => update("title", event.target.value)}
          required
          minLength={5}
          maxLength={100}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="edit-ad-description" className={labelClass}>الوصف</label>
        <textarea
          id="edit-ad-description"
          value={form.description}
          onChange={(event) => update("description", event.target.value)}
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          className={areaClass}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-ad-price" className={labelClass}>السعر (جنيه)</label>
          <input
            id="edit-ad-price"
            type="number"
            value={form.price}
            onChange={(event) => update("price", event.target.value)}
            min={0}
            max={1_000_000_000}
            step="any"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="edit-ad-category" className={labelClass}>القسم</label>
          <select
            id="edit-ad-category"
            value={form.categoryId}
            onChange={(event) => update("categoryId", event.target.value)}
            required
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="edit-ad-city" className={labelClass}>المدينة</label>
        <select
          id="edit-ad-city"
          value={form.city}
          onChange={(event) => update("city", event.target.value)}
          required
          className={inputClass}
        >
          <option value="">اختر المدينة</option>
          {CITY_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.cities.map((city) => <option key={city} value={city}>{city}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      <p className="text-[11px] text-muted">تعديل التفاصيل لا يغيّر الصور الحالية.</p>

      {error && (
        <p role="alert" className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full border border-wine bg-wine py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark disabled:opacity-60"
      >
        {loading ? "جاري الحفظ..." : "حفظ التعديلات"}
      </button>
    </form>
  );
}
