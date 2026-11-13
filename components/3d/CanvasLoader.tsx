"use client";

import React from "react";
import { Html, useProgress } from "@react-three/drei";

/**
 * Editorial scene loader that communicates loading progress of Three.js assets.
 * Renders inside a React Three Fiber Canvas using Drei's Html component.
 */
export function CanvasLoader() {
  const { progress, active } = useProgress();

  if (!active && progress === 100) return null;

  return (
    <Html center zIndexRange={[100, 0]}>
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center p-6 rounded-lg bg-nsc-abyss/90 border border-nsc-slateMoss/80 backdrop-blur-md min-w-[220px]"
      >
        <div className="flex items-center justify-between w-full mb-3 text-xs font-mono text-nsc-ashMuted">
          <span className="tracking-wider uppercase">Loading Scene</span>
          <span className="text-nsc-bioluminescent font-semibold">
            {Math.round(progress)}%
          </span>
        </div>

        {/* Minimalist progress bar */}
        <div className="w-full h-1 bg-nsc-slateMoss rounded-full overflow-hidden">
          <div
            className="h-full bg-nsc-bioluminescent transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <span className="mt-3 text-[10px] font-mono tracking-widest uppercase text-nsc-ashMuted/60">
          NSC • Spatial Assets
        </span>
      </div>
    </Html>
  );
}

