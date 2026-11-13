"use client";

import React from "react";
import { Compass, Sparkles } from "lucide-react";

interface WebGLFallbackProps {
  message?: string;
  className?: string;
}

/**
 * Editorial fallback displayed when WebGL is unsupported, disabled,
 * or when the user prefers reduced motion.
 */
export function WebGLFallback({
  message = "3D hardware acceleration is unavailable. Displaying static visual presentation.",
  className = "",
}: WebGLFallbackProps) {
  return (
    <div
      role="region"
      aria-label="3D graphics fallback display"
      className={`relative w-full h-full min-h-[400px] flex items-center justify-center overflow-hidden bg-nsc-abyss border border-nsc-slateMoss/40 ${className}`}
    >
      {/* Editorial ambient radial backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(47, 94, 72, 0.25) 0%, rgba(8, 12, 10, 0.95) 100%)",
        }}
      />

      <div className="relative z-10 max-w-md mx-auto p-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-nsc-emerald/30 bg-nsc-slateMoss/60 text-nsc-bioluminescent mb-6">
          <Compass className="w-5 h-5 animate-pulse" />
        </div>

        <p className="font-serif text-xl tracking-tight text-nsc-calcifiedWhite mb-2">
          Natural Sciences Club
        </p>
        <p className="font-mono text-xs tracking-wider uppercase text-nsc-ashMuted mb-6">
          University of Blida 1 • Spatial View
        </p>

        <p className="text-sm leading-relaxed text-nsc-ashMuted/90 font-sans border-t border-nsc-slateMoss/60 pt-4">
          {message}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-nsc-ashMuted/60 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-nsc-bioluminescent/70" />
          <span>Interactive narrative continues below</span>
        </div>
      </div>
    </div>
  );
}

