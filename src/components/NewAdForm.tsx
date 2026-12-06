"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CITY_GROUPS, MAX_AD_IMAGES, MAX_AD_IMAGE_SIZE } from "@/lib/constants";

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
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const previews = useMemo(
    () => selectedFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [selectedFiles],
  );

  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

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

    if (imageList.length + selectedFiles.length > MAX_AD_IMAGES) {
      setError(`أقصى عدد صور ${MAX_AD_IMAGES} صور`);
      return;
    }

    if (selectedFiles.some((file) => file.size > MAX_AD_IMAGE_SIZE)) {
      setError("حجم الصورة الواحدة لازم يكون ٤ ميجابايت أو أقل");
      return;
    }

    setLoading(true);
    try {
      const body = new FormData();
      body.set("title", form.title);
      body.set("description", form.description);
      body.set("price", form.price);
      body.set("city", form.city);
      body.set("categoryId", form.categoryId);
      body.set("images", JSON.stringify(imageList));
      selectedFiles.forEach((file) => body.append("files", file));

      const res = await fetch("/api/ads", {
        method: "POST",
        body,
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
        <label htmlFor="ad-title" className={labelClass}>عنوان الإعلان</label>
        <input
          id="ad-title"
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
        <label htmlFor="ad-description" className={labelClass}>الوصف</label>
        <textarea
          id="ad-description"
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
          <label htmlFor="ad-price" className={labelClass}>السعر (جنيه)</label>
          <input
            id="ad-price"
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
          <label htmlFor="ad-category" className={labelClass}>القسم</label>
          <select
            id="ad-category"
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
        <label htmlFor="ad-city" className={labelClass}>المدينة</label>
        <select
          id="ad-city"
          value={form.city}
          onChange={(e) => update("city", e.target.value)}
          required
          className={inputClass}
        >
          <option value="">اختر المدينة</option>
          {CITY_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.cities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div>
        <p className={labelClass}>
          صور الإعلان <span className="font-normal">(اختياري)</span>
        </p>
        <input
          id="ad-image-files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="peer sr-only"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            const newFiles = files.filter(
              (file) =>
                !selectedFiles.some(
                  (current) =>
                    current.name === file.name && current.lastModified === file.lastModified,
                ),
            );
            const nextFiles = [...selectedFiles, ...newFiles];
            const imageList = form.images.split("\n").map((line) => line.trim()).filter(Boolean);

            if (newFiles.some((file) => file.size > MAX_AD_IMAGE_SIZE)) {
              setError("حجم الصورة الواحدة لازم يكون ٤ ميجابايت أو أقل");
              event.currentTarget.value = "";
              return;
            }
            if (nextFiles.length + imageList.length > MAX_AD_IMAGES) {
              setError(`أقصى عدد صور ${MAX_AD_IMAGES} صور`);
              event.currentTarget.value = "";
              return;
            }

            setError("");
            setSelectedFiles(nextFiles);
            event.currentTarget.value = "";
          }}
        />
        <label
          htmlFor="ad-image-files"
          className="flex cursor-pointer flex-col gap-1 rounded-2xl border border-dashed border-line bg-paper/60 px-4 py-4 transition hover:border-wine peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-wine"
        >
          <span className="text-[13px] font-bold text-wine">اختار صور من جهازك</span>
          <span className="text-[11px] text-muted">
            JPG أو PNG أو WebP · {selectedFiles.length}/{MAX_AD_IMAGES} صور · ٤ ميجابايت للصورة
          </span>
        </label>
        {previews.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {previews.map(({ file, url }, index) => (
              <div key={`${file.name}-${file.lastModified}`} className="relative">
                <Image
                  src={url}
                  alt={`معاينة ${file.name}`}
                  width={76}
                  height={68}
                  unoptimized
                  className="h-[68px] w-[76px] rounded-lg border border-line object-cover"
                />
                <button
                  type="button"
                  aria-label={`إزالة ${file.name}`}
                  onClick={() => setSelectedFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  className="absolute -left-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-deep text-white transition hover:bg-danger"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3 w-3" aria-hidden>
                    <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        <label htmlFor="ad-image-urls" className={`${labelClass} mt-4`}>
          روابط صور إضافية <span className="font-normal">(اختياري)</span>
        </label>
        <textarea
          id="ad-image-urls"
          value={form.images}
          onChange={(e) => update("images", e.target.value)}
          placeholder={"حط كل رابط صورة في سطر لوحده\nhttps://example.com/image1.jpg"}
          rows={3}
          className={areaClass}
        />
        <p className="mt-1.5 text-[10.5px] text-muted">
          رابط واحد في كل سطر؛ إجمالي الصور المرفوعة والروابط لا يتجاوز {MAX_AD_IMAGES}.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border-r-2 border-danger bg-danger/5 px-3 py-2.5 text-[12px] text-danger">{error}</p>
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
