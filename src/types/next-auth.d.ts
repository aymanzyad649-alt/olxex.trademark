import type { DefaultSession } from "next-auth";

// NextAuth افتراضيًا مش بيعرف إن session.user فيه id، فبنزوّد الحقل بنفسنا
// عن طريق تعريفات TypeScript. من غير السطر ده هتلاقي خطأ لو حاولت تقرأ session.user.id.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
