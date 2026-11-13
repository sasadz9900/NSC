"use client";

import React, { useCallback } from "react";
import Image from "next/image";
import { TopHeader, HeroSection, WelcomeSection } from "@/components/nsc";

export default function Home() {
  // Preserve "Start the Journey" button handler cleanly
  const handleStartJourney = useCallback(() => {
    const welcomeEl = document.getElementById("welcome");
    if (welcomeEl) {
      welcomeEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <main className="relative min-h-screen bg-[#080C0A] text-white selection:bg-emerald-500/25 selection:text-white">
      {/* 
        Top Transparent Header:
        - Official NSC Logo at top-left
        - Official JOIN US badge (join-us.png) at top-right
      */}
      <TopHeader />

      {/* 
        1. First Homepage (Hero Section) — Intact:
        - Authentic full-screen chalkboard background (/assets/nsc/nsc-background.png)
        - Authentic integrated NS Club logo on torn paper badge
        - Interactive NSC Girl with 60 FPS directional tracking
        - Tactile "Start the Journey" clickable sign held by NSC Girl
      */}
      <HeroSection onStartJourney={handleStartJourney} />

      {/* 2. Welcome Experience (Step 1 Static Visual Layout) */}
      <WelcomeSection />

      {/* Clean Footer featuring Official NS Club Brand */}
      <footer className="w-full bg-black/95 py-10 px-5 sm:px-8 border-t border-emerald-950/60 flex flex-col items-center justify-center text-center text-xs font-mono text-stone-400">
        <div className="w-11 h-11 relative mb-3 bg-white/90 rounded-xl p-1 shadow-md opacity-95 hover:opacity-100 transition-opacity">
          <Image
            src="/assets/nsc/nsc-logo.png"
            alt="Natural Sciences Club Official Logo"
            width={44}
            height={44}
            className="w-full h-full object-contain"
          />
        </div>
        <p className="mb-1 text-white/90 font-medium">
          Natural Sciences Club (NSC) • Faculty of Natural and Life Sciences
        </p>
        <p className="text-white/40">
          University of Saad Dahlab Blida 1, Algeria • A Journey Inside NSC
        </p>
      </footer>
    </main>
  );
}
