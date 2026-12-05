"use client";

import { signOut } from "next-auth/react";

// زرار الخروج على شكل مربع رفيع جنب الأفاتار.
export default function LogoutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      aria-label="تسجيل الخروج"
      title="تسجيل الخروج"
      className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink/50 transition hover:border-wine hover:text-wine"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden
      >
        <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
        <path d="M10 17l-5-5 5-5" />
        <path d="M5 12h11" />
      </svg>
    </button>
  );
}
