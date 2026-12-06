import { handlers } from "@/lib/auth";

// NextAuth محتاج مسار API ثابت بيستقبل كل طلبات المصادقة
// (تسجيل الدخول، الخروج، قراءة الجلسة...). السطرين دول بيربطوا المسار بيه.
export const { GET, POST } = handlers;
