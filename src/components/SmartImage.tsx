"use client";

import { useEffect, useRef, useState } from "react";

// صور الإعلانات: بنعرض هيكل فاتح ناعم وهي بتتحمل، وأول ما توصل بتظهر
// بتلاشي بسيط. كده المستخدم بيشوف الإعلانات وهي بتحمل مش مساحات فاضية.
export default function SmartImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // لو الصورة متخزنة في الكاش بتحمّل قبل ما React يربط الأحداث،
  // فبنتأكد بنفسنا إنها خلصت عشان منسيبها مخفية.
  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true);
  }, []);

  return (
    <>
      {/* الهيكل الرمادي اللي بيبان قبل ما الصورة توصل */}
      {!loaded && <span aria-hidden className="absolute inset-0 animate-pulse bg-line/60" />}

      <span
        className={`absolute inset-0 transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`h-full w-full ${className}`}
        />
      </span>
    </>
  );
}
