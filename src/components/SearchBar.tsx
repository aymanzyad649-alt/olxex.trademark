// مربع البحث بنمط دوبيزل: حقل pill مدوّر وفيه زرار بحث عنابي جواه،
// واختيار القسم جوه نفس الحقل عشان المستخدم يوصل للي عايزه في خطوة واحدة.
type CategoryOption = { id: string; name: string; slug: string };

export default function SearchBar({
  categories,
  variant = "header",
  defaultValue = "",
  defaultCategory = "",
}: {
  categories: CategoryOption[];
  variant?: "header" | "hero";
  defaultValue?: string;
  defaultCategory?: string;
}) {
  const hero = variant === "hero";

  return (
    <form
      action="/ads"
      className={`search-pill w-full ${hero ? "h-14 shadow-[0_18px_40px_-28px_rgba(33,27,20,0.55)]" : "h-11"}`}
      role="search"
    >
      <span
        className={`grid shrink-0 place-items-center text-muted ${hero ? "w-12" : "w-10"}`}
        aria-hidden
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          className={hero ? "h-5 w-5" : "h-4 w-4"}
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" strokeLinecap="round" />
        </svg>
      </span>

      <input
        type="text"
        name="q"
        defaultValue={defaultValue}
        placeholder="ابحث عن موبايل، عربية، شقة..."
        aria-label="ابحث في الإعلانات"
        className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted focus:outline-none ${
          hero ? "text-[15px]" : "text-[13.5px]"
        }`}
      />

      {/* اختيار القسم جوه الحقل */}
      <div className="hidden items-center border-s border-line/80 pe-1 sm:flex">
        <select
          name="category"
          defaultValue={defaultCategory}
          aria-label="اختيار القسم"
          className="h-full max-w-32 cursor-pointer bg-transparent px-2.5 text-[12px] font-semibold text-ink/70 outline-none transition hover:text-wine"
        >
          <option value="">كل الأقسام</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {hero ? (
        <button
          type="submit"
          className="btn btn-primary m-1.5 rounded-full px-7 text-[13.5px]"
        >
          بحث
        </button>
      ) : (
        <button
          type="submit"
          aria-label="بحث"
          className="m-1 grid w-9 shrink-0 place-items-center rounded-full bg-wine text-white transition hover:bg-wine-dark"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} className="h-4 w-4" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </form>
  );
}
