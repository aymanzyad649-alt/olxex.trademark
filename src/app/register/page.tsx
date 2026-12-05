import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import RegisterForm from "./RegisterForm";

// ميتا صفحة التسجيل — صفحة خاصة فمش محتاجين فهرستها.
export const metadata: Metadata = buildMetadata({
  title: "إنشاء حساب جديد",
  description: "سجّل حساب جديد على أوكليكس مجانًا وانشر إعلاناتك في دقائق.",
  keywords: ["تسجيل", "حساب جديد", "أوكليكس"],
  noIndex: true,
});

// الصفحة دي Server Component بسيطة وظيفتها تقدّم الميتا،
// والفورم نفسه Client Component في ملف منفصل.
export default function RegisterPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center justify-center px-5 py-14">
      <RegisterForm />
    </div>
  );
}
