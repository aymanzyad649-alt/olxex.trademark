"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CITY_GROUPS } from "@/lib/constants";

export default function CitySelector() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCity = searchParams.get("city") ?? "";

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    const city = event.currentTarget.value;

    if (city) {
      params.set("city", city);
    } else {
      params.delete("city");
    }

    const query = params.toString();
    router.push(query ? `/ads?${query}` : "/ads");
  }

  return (
    <div className="hidden items-center gap-1.5 text-ink/60 lg:flex">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4 shrink-0" aria-hidden>
        <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      <select
        aria-label="اختيار المدينة"
        value={selectedCity}
        onChange={handleChange}
        className="max-w-36 cursor-pointer bg-transparent text-[12.5px] font-bold outline-none transition hover:text-wine focus-visible:text-wine"
      >
        <option value="">كل المناطق</option>
        {CITY_GROUPS.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.cities.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
