import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// الملف ده بيشتغل قبل أي صفحة (زي middleware في النسخ القديمة، لكن اسمه في
// Next 16 بقى proxy). وظيفته حاجتين:
// 1. يمنع الزائر الغير مسجّل من صفحات معينة ويوّديه على /login.
// 2. يمنع المستخدم المسجّل من فتح صفحة الدخول/التسجيل تاني.
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = Boolean(req.auth);

  // الصفحات اللي محتاجة تسجيل دخول.
  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/ads/new") ||
    pathname.startsWith("/favorites");

  // صفحات الدخول والتسجيل.
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

  // زائر بيحاول يدخل صفحة محمية؟ نبعته للدخول ونحفظ له الصفحة اللي كان عايزها.
  if (isProtected && !isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // مستخدم مسجّل بيحاول يفتح صفحة الدخول؟ نرجّعه للرئيسية.
  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
});

// بنشغّل الـ proxy على كل الصفحات ما عدا ملفات API والملفات الثابتة
// عشان ميأثرش على تحميل الـ CSS والصور.
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
