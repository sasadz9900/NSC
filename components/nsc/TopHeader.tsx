"use client";

import React, { useCallback } from "react";
import Image from "next/image";
import Link from "next/link";

export function TopHeader() {
  const handleJoinClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const welcomeSection = document.getElementById("welcome");
    if (welcomeSection) {
      welcomeSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <header
      role="banner"
      aria-label="Natural Sciences Club Top Header"
      className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5 md:px-10 md:py-6 bg-transparent pointer-events-none select-none"
    >
      {/* Left side — Official NSC Logo */}
      <Link
        href="/"
        className="pointer-events-auto flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nsc-bioluminescent rounded-xl transition-transform duration-200 hover:scale-105 active:scale-95"
        aria-label="Natural Sciences Club Homepage"
      >
        <div className="relative w-12 h-14 sm:w-14 sm:h-16 flex items-center justify-center bg-white/85 backdrop-blur-sm rounded-2xl p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.45)] ring-1 ring-white/40">
          <Image
            src="/assets/nsc/nsc-logo.png"
            alt="Natural Sciences Club Official Logo"
            width={70}
            height={86}
            priority
            className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.2)] transition-all duration-200"
          />
        </div>
      </Link>

      {/* Right side — Official Handcrafted "JOIN US" Badge Icon (from nb.png) */}
      <a
        href="#welcome"
        onClick={handleJoinClick}
        className="pointer-events-auto group block relative h-12 sm:h-14 md:h-16 w-auto aspect-[1774/887] transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nsc-bioluminescent rounded-lg"
        aria-label="Join Natural Sciences Club"
      >
        <Image
          src="/assets/nsc/join-us.png"
          alt="Natural Sciences Club Join Us Badge"
          width={220}
          height={110}
          priority
          className="h-full w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)] group-hover:drop-shadow-[0_8px_22px_rgba(0,0,0,0.85)] transition-all duration-200"
        />
      </a>
    </header>
  );
}

