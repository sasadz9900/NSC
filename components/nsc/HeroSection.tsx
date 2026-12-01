"use client";

import React from "react";
import Image from "next/image";
import { ChromaVideoCanvas } from "./ChromaVideoCanvas";
import { ChevronDown } from "lucide-react";

interface HeroSectionProps {
  onStartJourney: () => void;
}

export function HeroSection({ onStartJourney }: HeroSectionProps) {
  return (
    <section
      id="hero"
      aria-label="Start the Journey Hero"
      className="relative w-full h-screen overflow-hidden flex flex-col justify-center items-center select-none"
    >
      {/* Target anchor for #start-here */}
      <div id="start-here" className="absolute top-0 left-0 w-full h-0 pointer-events-none" />
      {/* Background Layer: Handcrafted Chalkboard & Papercraft Environment */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Image
          src="/assets/nsc/nsc-background.png"
          alt="NS Club Chalkboard Environment"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center pointer-events-none"
        />
        {/* Subtle vignette for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/35 pointer-events-none" />
      </div>

      {/* Main Interactive Character with Tracking & Clickable Sign */}
      <div className="relative z-10 w-full max-w-[1200px] px-4 sm:px-6 flex flex-col items-center justify-center -mt-4 sm:-mt-6 pointer-events-none">
        <ChromaVideoCanvas onJourneyClick={onStartJourney} />
      </div>

      {/* Subtle Hint / Scroll Indicator at bottom */}
      <button
        type="button"
        onClick={onStartJourney}
        className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 opacity-75 hover:opacity-100 transition-opacity cursor-pointer group pointer-events-auto"
      >
        <span className="font-mono text-[11px] sm:text-xs tracking-widest uppercase text-white/80 group-hover:text-nsc-bioluminescent transition-colors">
          Click Sign to Begin
        </span>
        <ChevronDown className="w-4 h-4 text-white/70 group-hover:text-nsc-bioluminescent animate-bounce transition-colors" />
      </button>
    </section>
  );
}

