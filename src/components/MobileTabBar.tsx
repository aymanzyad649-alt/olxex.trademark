"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

// شريط سفلي ثابت على الموبايل زي تطبيق دوبيزل.
export default function MobileTabBar({ loggedIn }: { loggedIn?: boolean }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isLoggedIn = loggedIn ?? Boolean(session?.user);

  // صفحة تفاصيل الإعلان ليها شريط تواصل خاص بيها أسفل الشاشة،
  // فبنخفي شريط التابات هناك عشان الشاشتين ميتزاحموش.
  const isAdDetails = /^\/ads\/(?!new(?:\/|$))[^/]+$/.test(pathname);
  if (isAdDetails) return null;

  const items = [
    {
      href: "/",
      label: "الرئيسية",
      active: pathname === "/",
      icon: (
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
      ),
    },
    {
      href: "/ads",
      label: "الإعلانات",
      active: pathname.startsWith("/ads") && pathname !== "/ads/new",
      icon: <path d="M4 6h16M4 12h16M4 18h10" />,
    },
    {
      href: "/favorites",
      label: "المفضلة",
      active: pathname.startsWith("/favorites"),
      icon: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />,
    },
    {
      href: isLoggedIn ? "/dashboard" : "/login",
      label: isLoggedIn ? "حسابي" : "دخول",
      active: pathname.startsWith("/dashboard") || pathname.startsWith("/login"),
      icon: (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </>
      ),
    },
  ];

  return (
    <nav className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/97 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {items.slice(0, 2).map((item) => (
          <TabItem key={item.href} {...item} />
        ))}

        {/* زرار النشر في النص — بارز زي دوبيزل */}
        <Link
          href="/ads/new"
          aria-label="أضف إعلان"
          className="relative -top-4 grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-paper bg-wine text-white shadow-lg transition active:scale-95"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-6 w-6" aria-hidden>
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
        </Link>

        {items.slice(2).map((item) => (
          <TabItem key={item.href} {...item} />
        ))}
      </div>
    </nav>
  );
}

function TabItem({
  href,
  label,
  active,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-bold transition-colors ${
        active ? "text-wine" : "text-ink/45"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden
      >
        {icon}
      </svg>
      {label}
    </Link>
  );
}
