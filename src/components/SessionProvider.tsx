"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import type { ReactNode } from "react";

// بنلف التطبيق كله بـ SessionProvider عشان أي Client Component يقدر
// يستخدم useSession أو يعمل signOut من غير ما نمرر السيشن يدويًا.
export default function SessionProvider({ children }: { children: ReactNode }) {
  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}
