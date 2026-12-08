import type { NextAuthConfig } from "next-auth";
import { isDemoAccountDisabled } from "@/lib/demo-account-policy";

// إعدادات المصادقة compatibl مع Edge/Proxy runtime (بدون Prisma/DB).
// proxy.ts يستخدم هذا الإعداد فقط للتحقق من التوكن/الجلسة.
export const authConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (isDemoAccountDisabled(user?.email ?? token.email)) return null;
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
