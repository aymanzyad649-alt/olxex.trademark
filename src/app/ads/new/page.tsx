import StaticModeNotice from "@/components/StaticModeNotice";

export default function NewAdPage() {
  return (
    <StaticModeNotice
      title="النشر غير متاح في النسخة التجريبية"
      description="الإعلانات المعروضة ثابتة للمعاينة. لا يمكن إنشاء حساب أو إضافة إعلان من دون خدمة تخزين."
    />
  );
}
