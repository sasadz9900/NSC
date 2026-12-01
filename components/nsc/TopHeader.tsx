"use client";

import React, { useCallback, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TopNavigation } from "./TopNavigation";
import { smoothScrollTo } from "./utils/smoothScroll";
import { isSofaMessy, triggerSofaNavWarning } from "./utils/sofaState";

export function TopHeader() {
  const pathname = usePathname();
  const isOnJoinRoute = pathname === "/join" || pathname === "/be-a-member";
  const [isJoinBlocked, setIsJoinBlocked] = useState(false);
  const joinBlockedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleJoinClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSofaMessy()) {
      e.preventDefault();
      e.stopPropagation();
      setIsJoinBlocked(true);
      if (joinBlockedTimerRef.current) clearTimeout(joinBlockedTimerRef.current);
      joinBlockedTimerRef.current = setTimeout(() => setIsJoinBlocked(false), 700);
      triggerSofaNavWarning();
      return;
    }

    if (pathname === "/join" || pathname === "/be-a-member") {
      e.preventDefault();
      smoothScrollTo("membership-form");
    }
  }, [pathname]);

  const handleLogoClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSofaMessy()) {
      e.preventDefault();
      e.stopPropagation();
      triggerSofaNavWarning();
      return;
    }

    if (pathname === "/") {
      e.preventDefault();
      window.history.pushState(null, "", "#start-here");
      smoothScrollTo(0);
    }
  }, [pathname]);

  return (
    <header
      role="banner"
      aria-label="Natural Sciences Club Top Navigation"
      className="fixed top-0 left-0 right-0 z-50 w-full bg-transparent pointer-events-none select-none transition-all duration-300"
    >
      {/* 
        Single unified horizontal floating navigation layout:
        [1. NSC Logo] --- [6 enlarged section stickers] --- [Join Us Badge]
        Transparent container — zero opaque bar or black strip.
      */}
      <div className="w-full max-w-[1440px] mx-auto px-2 sm:px-5 md:px-7 pt-2 sm:pt-3 flex items-center justify-between flex-nowrap pointer-events-none gap-1 sm:gap-2">
        {/* 1. LEFT: NSC Club Logo */}
        <div className="pointer-events-auto flex-shrink-0 flex items-center">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl sm:rounded-2xl transition-transform duration-300 hover:scale-105 active:scale-95"
            aria-label="Natural Sciences Club Homepage"
          >
            <div className="relative h-9 min-[430px]:h-11 sm:h-12 md:h-14 lg:h-16 xl:h-[72px] w-auto aspect-[56/68] flex items-center justify-center bg-white/95 rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-[0_3px_10px_rgba(0,0,0,0.35)] ring-1 ring-white/60">
              <Image
                src="/assets/nsc/nsc-logo.png"
                alt="Natural Sciences Club Official Logo"
                width={56}
                height={68}
                priority
                className="h-full w-auto object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
              />
            </div>
          </Link>
        </div>

        {/* 2. CENTER: Six Section Navigation Stickers */}
        <div className="pointer-events-auto flex-1 flex items-center justify-center min-w-0">
          <TopNavigation />
        </div>

        {/* 3. RIGHT: Prominent Enlarged Join Us Badge */}
        <div className="pointer-events-auto flex-shrink-0 flex items-center">
          <Link
            href="/join"
            onClick={handleJoinClick}
            aria-current={isOnJoinRoute ? "page" : undefined}
            className={`group block relative h-9 min-[430px]:h-11 sm:h-13 md:h-16 lg:h-[76px] xl:h-[84px] w-auto aspect-[1774/887] transition-all duration-300 ease-out hover:scale-108 hover:-translate-y-1 hover:rotate-1 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-lg ${
              isJoinBlocked
                ? "scale-95 drop-shadow-[0_0_22px_rgba(239,68,68,0.95)] ring-2 ring-red-500/90 animate-pulse"
                : isOnJoinRoute
                ? "scale-105 drop-shadow-[0_0_18px_rgba(255,215,100,0.95)] drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
                : ""
            }`}
            aria-label="Join Natural Sciences Club"
          >
            <Image
              src="/assets/nsc/join-us.png"
              alt="Natural Sciences Club Join Us Badge"
              width={240}
              height={120}
              priority
              className="h-full w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] group-hover:drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)] transition-all duration-300"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}
