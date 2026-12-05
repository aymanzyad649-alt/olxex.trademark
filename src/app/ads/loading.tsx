// شاشة تحميل بسيطة بتظهر أثناء جلب الإعلانات.
export default function AdsLoading() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-8">
      <div className="mb-6 space-y-3 border-b border-line pb-6">
        <div className="h-2.5 w-20 animate-pulse rounded-full bg-line/70" />
        <div className="h-10 w-56 animate-pulse rounded-xl bg-line/70" />
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="h-80 w-full animate-pulse rounded-2xl border border-line bg-line/40 lg:w-[240px]" />

        <div className="flex-1">
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index}>
                <div className="aspect-[4/3] animate-pulse rounded-2xl border border-line bg-line/40" />
                <div className="space-y-2 pt-3">
                  <div className="h-5 w-1/2 animate-pulse rounded-full bg-line/70" />
                  <div className="h-3 w-full animate-pulse rounded-full bg-line/50" />
                  <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-line/40" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
