import Link from "next/link";

export default function StaticModeNotice({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="mx-auto max-w-[760px] px-5 py-20 text-center">
      <p className="text-[9px] font-bold tracking-[0.3em] text-gold" dir="ltr">
        DEMO MODE
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-xl text-[13px] leading-7 text-muted">{description}</p>
      <Link
        href="/ads"
        className="mt-7 inline-flex rounded-full border border-wine bg-wine px-6 py-3 text-[13px] font-bold text-white transition hover:bg-wine-dark"
      >
        تصفّح الإعلانات
      </Link>
    </section>
  );
}
