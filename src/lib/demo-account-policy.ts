const demoAccountEmails = new Set(["demo@nolx.local", "sara@nolx.local"]);

// الحساب التجريبي متاح افتراضيًا عشان أي حد يجرّب الموقع من غير ما يعمل حساب.
// لو عايز تقفله في الإنتاج حط DISABLE_DEMO_ACCOUNT=true في متغيرات البيئة.
export function isDemoAccountDisabled(email: string | null | undefined): boolean {
  if (process.env.DISABLE_DEMO_ACCOUNT !== "true") return false;
  return demoAccountEmails.has(email?.trim().toLowerCase() ?? "");
}
