import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileTabBar from "@/components/MobileTabBar";
import BackToTop from "@/components/BackToTop";
import MouseTrail from "@/components/MouseTrail";
import SessionProvider from "@/components/SessionProvider";
import GoogleTagManager from "@/components/GoogleTagManager";
import JsonLd from "@/components/JsonLd";
import { siteJsonLd } from "@/lib/structured-data";

// بيانات الموقع الأساسية: العنوان الافتراضي، القالب اللي بيضاف لاسم كل صفحة،
// والوصف والكلمات المفتاحية اللي بتظهر في محركات البحث.
export const metadata: Metadata = {
  // اللينك الأساسي اللي بيتستخدم في بناء روابط الميتا والصور.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3200"),
  title: {
    default: "أوكليكس | بيع واشتري اللي يليق بيك",
    template: "%s | أوكليكس",
  },
  description:
    "منصة إعلانات مبوبة للبيع والشراء: سيارات، عقارات، موبايلات، أثاث وأكتر — بيع واشتري اللي يليق بيك.",
  applicationName: "أوكليكس",
  category: "marketplace",
  keywords: ["إعلانات مبوبة", "بيع وشراء", "سيارات", "عقارات", "موبايلات", "أثاث", "أوكليكس"],
  authors: [{ name: "أوكليكس" }],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "أوكليكس",
    title: "أوكليكس | بيع واشتري اللي يليق بيك",
    description:
      "منصة إعلانات مبوبة للبيع والشراء: سيارات، عقارات، موبايلات، أثاث وأكتر — بيع واشتري اللي يليق بيك.",
  },
  twitter: {
    card: "summary",
    title: "أوكليكس | بيع واشتري اللي يليق بيك",
    description:
      "منصة إعلانات مبوبة للبيع والشراء: سيارات، عقارات، موبايلات، أثاث وأكتر — بيع واشتري اللي يليق بيك.",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  robots: { index: true, follow: true },
};

// لون شريط المتصفح على الموبايل + إجبار الوضع الفاتح.
export const viewport: Viewport = {
  themeColor: "#f5efe4",
  colorScheme: "light dark",
};

// الـ layout بيلف كل صفحات الموقع: هيدر فوق، محتوى في النص، فوتر تحت.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar-EG" dir="rtl" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var saved=localStorage.getItem("theme");var theme=saved==="dark"||saved==="light"?saved:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=theme;}catch(e){}})();`,
          }}
        />
        {/* Google AdSense - will be rendered if ADSENSE_CLIENT and ADSENSE_SLOT are set */}
        {process.env.NEXT_PUBLIC_ADSENSE_CLIENT && process.env.NEXT_PUBLIC_ADSENSE_SLOT && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        )}
        {/* Amiri للعناوين السيرِف + Cairo للنصوص. لو النت مقطوع بيرجع لخط النظام. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-paper text-ink antialiased selection:bg-gold-soft selection:text-ink">
        <GoogleTagManager containerId={process.env.NEXT_PUBLIC_GTM_ID} />
        <JsonLd data={siteJsonLd()} />
        <SessionProvider>
          {/* مؤشر الماوس المخصص + بتلات الورد */}
          <MouseTrail />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileTabBar />
          <BackToTop />
        </SessionProvider>
      </body>
    </html>
  );
}
