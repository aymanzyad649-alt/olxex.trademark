"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CITY_GROUPS } from "@/lib/constants";

// اختيار المدينة بشكل pill زي دوبيزل: أيقونة دبوس + الاسم + سهم.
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
    <label className="flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-ink/80 transition hover:border-wine/45 focus-within:border-wine/45">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4 shrink-0 text-wine" aria-hidden>
        <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      <select
        aria-label="اختيار المدينة"
        value={selectedCity}
        onChange={handleChange}
        className="max-w-28 cursor-pointer appearance-none bg-transparent text-[12.5px] font-bold outline-none"
      >
        <option value="">كل المدن</option>
        {CITY_GROUPS.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.cities.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden>
        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
