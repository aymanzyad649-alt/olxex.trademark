// مربع بحث "إديتوريال": حواف مدوّرة ناعمة، إطار رفيع، واختيار قسم وزرار عنابي.
type CategoryOption = { id: string; name: string; slug: string };

export default function SearchBar({ categories }: { categories: CategoryOption[] }) {
  return (
    <form
      action="/ads"
      className="flex h-11 w-full items-stretch overflow-hidden rounded-2xl border border-line bg-card transition focus-within:border-wine/60"
    >
      {/* أيقونة البحث */}
      <span className="grid w-10 shrink-0 place-items-center text-muted" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" strokeLinecap="round" />
        </svg>
      </span>

      <input
        type="text"
        name="q"
        placeholder="ابحث عن موبايل، عربية، شقة..."
        className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink placeholder:text-muted focus:outline-none"
      />

      {/* اختيار القسم جوه مربع البحث */}
      <div className="hidden items-center border-r border-line sm:flex">
        <select
          name="category"
          aria-label="اختيار القسم"
          className="h-full max-w-28 cursor-pointer bg-transparent px-3 text-[11.5px] font-medium text-ink/60 outline-none"
        >
          <option value="">كل الأقسام</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {/* زرار البحث */}
      <button
        type="submit"
        aria-label="بحث"
        className="grid w-11 shrink-0 place-items-center bg-wine text-white transition hover:bg-wine-dark"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}
