import StaticModeNotice from "@/components/StaticModeNotice";

export default function LoginPage() {
  return (
    <StaticModeNotice
      title="تسجيل الدخول غير متاح"
      description="هذه نسخة عرض ببيانات ثابتة ولا تنشئ حسابات أو جلسات مستخدمين."
    />
  );
}
