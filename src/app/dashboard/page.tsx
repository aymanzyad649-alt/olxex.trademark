import StaticModeNotice from "@/components/StaticModeNotice";

export default function DashboardPage() {
  return (
    <StaticModeNotice
      title="لوحة الحساب غير متاحة"
      description="لا توجد حسابات في النسخة التجريبية التي تعمل ببيانات ثابتة."
    />
  );
}
