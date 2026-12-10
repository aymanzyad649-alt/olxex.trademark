"use client";

import { useEffect } from "react";

// بيضيف ظل خفيف للهيدر أول ما الصفحة تتسكرول — نفس إحساس دوبيزل.
export default function ScrollShadow() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;

    const onScroll = () => {
      header.dataset.scrolled = window.scrollY > 6 ? "true" : "false";
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return null;
}
