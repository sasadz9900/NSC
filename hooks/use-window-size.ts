"use client";

import { useSyncExternalStore } from "react";

export interface WindowSize {
  width: number;
  height: number;
  aspectRatio: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

const serverSize: WindowSize = {
  width: 1920,
  height: 1080,
  aspectRatio: 16 / 9,
  isMobile: false,
  isTablet: false,
  isDesktop: true,
};

let cachedSize: WindowSize = serverSize;

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", callback, { passive: true });
  return () => window.removeEventListener("resize", callback);
}

function getSnapshot(): WindowSize {
  if (typeof window === "undefined") return serverSize;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspectRatio = height > 0 ? width / height : 1;

  if (cachedSize.width !== width || cachedSize.height !== height) {
    cachedSize = {
      width,
      height,
      aspectRatio,
      isMobile: width < 768,
      isTablet: width >= 768 && width < 1024,
      isDesktop: width >= 1024,
    };
  }
  return cachedSize;
}

function getServerSnapshot(): WindowSize {
  return serverSize;
}

/**
 * SSR-safe hook to track viewport dimensions and device category.
 * Leverages useSyncExternalStore to eliminate cascading re-renders.
 */
export function useWindowSize(): WindowSize {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
