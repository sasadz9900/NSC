"use client";

import React, { useCallback, useEffect } from "react";
import {
  TopHeader,
  HeroSection,
  WelcomeSection,
  SofaSection,
  BreakTimeSection,
  PinkHopeSection,
  AchievementsSection,
  Footer,
  smoothScrollTo,
  isSofaMessy,
  triggerSofaNavWarning,
} from "@/components/nsc";

export default function Home() {
  // Global click interception for in-page section links to ensure smooth scroll animation
  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      // Don't intercept if modifier keys pressed or default prevented
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // Match in-page hash links like "#welcome" or "/#welcome"
      const match = href.match(/^(\/)?#([a-zA-Z0-9_-]+)$/);
      if (match) {
        const targetId = match[2];
        const el = document.getElementById(targetId);
        if (el) {
          e.preventDefault();
          window.history.pushState(null, "", `#${targetId}`);
          smoothScrollTo(targetId);
        }
      }
    };

    document.addEventListener("click", handleAnchorClick);
    return () => document.removeEventListener("click", handleAnchorClick);
  }, []);

  // Preserve "Start the Journey" button handler with controlled smooth scroll
  const handleStartJourney = useCallback(() => {
    if (isSofaMessy()) {
      triggerSofaNavWarning();
      return;
    }
    window.history.pushState(null, "", "#welcome");
    smoothScrollTo("welcome");
  }, []);

  return (
    <main className="relative min-h-screen bg-[#080C0A] text-white selection:bg-emerald-500/25 selection:text-white overflow-x-hidden">
      {/* 
        Top Transparent Floating Navigation:
        - Official NSC Logo on left
        - Six enlarged navigation illustrations in center
        - Official JOIN US badge on right
      */}
      <TopHeader />

      {/* 1. Start Here (Hero Section) */}
      <HeroSection onStartJourney={handleStartJourney} />

      {/* 2. Welcome to NSC */}
      <WelcomeSection />

      {/* 3. The Sofa (Interactive club-room scene) */}
      <SofaSection />

      {/* 4. The Break Time (Interactive cozy corner & Club Rule No. 02) */}
      <BreakTimeSection />

      {/* 5. Pink Hope (A Corner of Hope & Support) */}
      <PinkHopeSection />

      {/* 6. Our Achievements (Certificates, Medals & Awards Exhibition) */}
      <AchievementsSection />

      {/* Clean Scrapbook Footer featuring Official NSC Contacts & Social Links */}
      <Footer />
    </main>
  );
}
