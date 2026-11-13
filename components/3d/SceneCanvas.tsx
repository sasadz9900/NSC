"use client";

import React, { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { themeConfig } from "@/config/theme";
import { useWebGLSupport } from "@/hooks/use-webgl-support";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import { WebGLFallback } from "./WebGLFallback";
import { CanvasLoader } from "./CanvasLoader";
import type { SceneCanvasProps } from "@/types/3d";

/**
 * Core 3D Viewport container.
 *
 * Implements:
 * - Dynamic DPR clamping to balance high-DPI clarity with GPU thermals.
 * - Automatic WebGL hardware detection and graceful non-3D fallback.
 * - Accessibility compliance with prefers-reduced-motion.
 * - Scene error boundary protection against context loss and shader crashes.
 * - ACES Filmic tone mapping for cinematic rendering.
 */
export function SceneCanvas({
  children,
  className = "",
  camera,
  fallback,
  priorityRendering = false,
}: SceneCanvasProps) {
  const { isSupported, isChecking, tier } = useWebGLSupport();
  const prefersReducedMotion = useReducedMotion();

  // Determine clamped device pixel ratio based on device tier
  const dpr = useMemo<[number, number]>(() => {
    if (tier === "low") {
      return [1, 1];
    }
    if (tier === "medium") {
      return [1, 1.5];
    }
    return [1, themeConfig.rendering.maxDpr];
  }, [tier]);

  // While checking WebGL or if unsupported, display fallback
  if (!isChecking && !isSupported) {
    return <>{fallback || <WebGLFallback />}</>;
  }

  // If user explicitly requests reduced motion and priority is not set, provide graceful static fallback
  if (prefersReducedMotion && !priorityRendering) {
    return (
      <>
        {fallback || (
          <WebGLFallback message="Reduced motion mode enabled. 3D animations are paused to respect accessibility preferences." />
        )}
      </>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <SceneErrorBoundary fallback={fallback}>
        <Canvas
          dpr={dpr}
          camera={{
            fov: camera?.fov ?? themeConfig.rendering.fov,
            near: camera?.near ?? themeConfig.rendering.near,
            far: camera?.far ?? themeConfig.rendering.far,
            position: camera?.position ?? [0, 0, 5],
          }}
          gl={{
            antialias: tier !== "low",
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
        >
          <Suspense fallback={<CanvasLoader />}>{children}</Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}

