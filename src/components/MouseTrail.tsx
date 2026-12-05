"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

// بتلة ورد واحدة في مسار الماوس.
type Petal = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
};

// مؤشر الماوس المخصص: نقطة عنابية بتتحرك فورًا، وحلقة ذهبية بتلحقها
// بنعومة، وبتلات ورد بتتناثر مع الحركة في أي مكان في الموقع.
export default function MouseTrail() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [petals, setPetals] = useState<Petal[]>([]);

  const lastSpawn = useRef(0);
  const lastPos = useRef({ x: 0, y: 0 });
  const petalId = useRef(0);

  useEffect(() => {
    // التأثير ده للم ماوس حقيقي بس (مش شاشات تاتش).
    // على التاتش الـ CSS بيخفيه أصلًا، فبنوفّر الاستماع للأحداث.
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const center = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let targetX = center.x;
    let targetY = center.y;
    let ringX = center.x;
    let ringY = center.y;
    let frame = 0;

    // حركة الماوس: بنحرك النقطة فورًا وبنطلّع بتلة كل شوية.
    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;

      if (dotRef.current) {
        dotRef.current.style.opacity = "1";
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) ringRef.current.style.opacity = "1";

      const now = performance.now();
      const distance = Math.hypot(targetX - lastPos.current.x, targetY - lastPos.current.y);

      // بنطلّع بتلة كل 70ms بشرط إن الماوس اتحرك مسافة محسوسة.
      if (now - lastSpawn.current > 70 && distance > 4) {
        lastSpawn.current = now;
        lastPos.current = { x: targetX, y: targetY };

        const petal: Petal = {
          id: ++petalId.current,
          x: targetX,
          y: targetY,
          dx: (Math.random() - 0.5) * 80,
          dy: 36 + Math.random() * 54,
          rot: Math.random() * 360,
        };

        // بنحتفظ بآخر 14 بتلة بس عشان الأداء.
        setPetals((prev) => [...prev.slice(-13), petal]);

        window.setTimeout(() => {
          setPetals((prev) => prev.filter((item) => item.id !== petal.id));
        }, 900);
      }
    };

    const show = () => {
      if (dotRef.current) dotRef.current.style.opacity = "1";
      if (ringRef.current) ringRef.current.style.opacity = "1";
    };
    const hide = () => {
      if (dotRef.current) dotRef.current.style.opacity = "0";
      if (ringRef.current) ringRef.current.style.opacity = "0";
    };

    // الحلقة بتلحق النقطة بنسبة بسيطة كل فريم.
    const loop = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      frame = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerenter", show);
    document.addEventListener("pointerleave", hide);
    frame = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerenter", show);
      document.removeEventListener("pointerleave", hide);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden />
      <div ref={dotRef} className="cursor-dot" aria-hidden />

      {petals.map((petal) => (
        <span
          key={petal.id}
          className="cursor-petal"
          aria-hidden
          style={
            {
              left: petal.x,
              top: petal.y,
              "--petal-dx": `${petal.dx}px`,
              "--petal-dy": `${petal.dy}px`,
              "--petal-rot": `${petal.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}
