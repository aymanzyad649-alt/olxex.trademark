// كومبوننت صغير بيحط بلوك JSON-LD في الصفحة.
// بنهرّب علامة < عشان أي نص جاي من المستخدم (زي عنوان إعلان)
// ميقدرش يقفل الـ script ويكسر الصفحة.
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
