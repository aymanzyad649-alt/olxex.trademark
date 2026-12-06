"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const previousUrl = useRef<string | null>(null);

  useEffect(() => {
    const pagePath = search ? `${pathname}?${search}` : pathname;
    if (previousUrl.current === null) {
      previousUrl.current = pagePath;
      return;
    }

    if (previousUrl.current === pagePath) return;
    previousUrl.current = pagePath;
    window.gtag?.("event", "page_view", {
      page_path: pagePath,
      page_location: window.location.href,
    });
  }, [pathname, search]);

  return null;
}

export default function GoogleAnalytics({
  measurementId,
}: {
  measurementId?: string;
}) {
  if (
    process.env.NODE_ENV !== "production" ||
    !measurementId ||
    !/^G-[A-Z0-9]+$/.test(measurementId)
  ) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          window.gtag = function(){window.dataLayer.push(arguments);};
          window.gtag('js', new Date());
          window.gtag('config', '${measurementId}');
        `}
      </Script>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}
