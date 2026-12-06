import StaticModeNotice from "@/components/StaticModeNotice";

export default function RegisterPage() {
  return (
    <StaticModeNotice
      title="إنشاء الحساب غير متاح"
      description="هذه النسخة مخصّصة لتصفح الإعلانات التجريبية فقط."
    />
  );
}
