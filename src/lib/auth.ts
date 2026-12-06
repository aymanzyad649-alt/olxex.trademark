import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

// إعدادات المصادقة (تسجيل الدخول) باستخدام NextAuth.
// استخدمنا Credentials يعني الإيميل والباسورد بيتقروا من الداتابيز بتاعتنا.
export const { handlers, signIn, signOut, auth } = NextAuth({
  // NextAuth بيحتاج secret عشان يوقّع الـ JWT. بنقرأ AUTH_SECRET الجديد
  // وبنرجع لـ NEXTAUTH_SECRET القديم لو موجود عشان التوافق.
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,

  // trustHost بيمنع تحذيرات الأمان لما تشغّل المشروع محليًا على localhost.
  trustHost: true,

  providers: [
    Credentials({
      // الحقول اللي بتظهر في فورم الدخول (NextAuth بيستخدمها في صفحة /login).
      credentials: {
        email: { label: "البريد الإلكتروني", type: "email" },
        password: { label: "كلمة المرور", type: "password" },
      },

      // authorize هي اللي بتتأكد إن البيانات صح قبل ما نعمل جلسة.
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");

        if (!email || !password) return null;

        // بندوّر على المستخدم بالإيميل.
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        // بنقارن الباسورد اللي المستخدم كتبه بالهاش المخزّن.
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return null;

        // اللي بنرجعه هنا هو اللي بيتحط في الجلسة.
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],

  // الجلسة هتكون JWT (مش مخزّنة في الداتابيز) عشان أبسط وأسرع.
  session: { strategy: "jwt" },

  // صفحة الدخول بتاعتنا بدل الصفحة الافتراضية.
  pages: { signIn: "/login" },

  callbacks: {
    // jwt بيتنادى وقت إنشاء/تحديث التوكن، وهنا بننقل id المستخدم جواه.
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },

    // session بيتنادى عشان يبني الكائن اللي بيتقرأ في الواجهة.
    // بننقل الـ id من التوكن للـ session عشان نعرف صاحب الإعلان.
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
