"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// سلوك الهيدر على الموبايل بس:
// وهو نازل في الصفحة بيختفي لفوق عشان يفضى مساحة للعرض،
// وأول ما يرجع يطلع تاني بينزل ويظهر. على الديسكتوب بيفضل ثابت.
export default function MobileHeaderScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;

    const media = window.matchMedia("(max-width: 767px)");
    let lastY = window.scrollY;
    let hidden = false;
    let ticking = false;

    const setHidden = (next: boolean) => {
      if (hidden === next) return;
      hidden = next;
      header.dataset.hidden = next ? "true" : "false";
    };

    // بنحسب اتجاه السكرول كل فريم بدل كل حدث عشان الحركة تبقى ناعمة.
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;

      // على الديسكتوب أو فوق خالص: الهيدر ظاهر دايمًا.
      if (!media.matches || y <= 8) {
        setHidden(false);
        lastY = y;
        return;
      }

      // بنتجاهل الحركات الصغيرة عشان الهيدر ميرفش.
      if (Math.abs(delta) < 6) return;

      // نازل لتحت وعدّينا أول جزء من الصفحة → اخفي.
      // طالع لفوق → رجّع الهيدر.
      if (delta > 0 && y > 80) setHidden(true);
      else if (delta < 0) setHidden(false);

      lastY = y;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    // لو المستخدم ركّز على حاجة جوه الهيدر (بحث/لينك) لازم يبان.
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && header.contains(event.target)) setHidden(false);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    media.addEventListener("change", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocusIn);
      media.removeEventListener("change", onScroll);
    };
  }, []);

  // مع كل تنقل بين الصفحات الصفحة بترجع لفوق، فبنضمن إن الهيدر ظاهر.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (header) header.dataset.hidden = "false";
  }, [pathname]);

  return null;
}
