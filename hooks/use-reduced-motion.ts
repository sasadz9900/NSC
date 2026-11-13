"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }

  const mediaQueryList = window.matchMedia(QUERY);

  if (mediaQueryList.addEventListener) {
    mediaQueryList.addEventListener("change", callback);
    return () => mediaQueryList.removeEventListener("change", callback);
  } else {
    mediaQueryList.addListener(callback);
    return () => mediaQueryList.removeListener(callback);
  }
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Detects if the user has requested the system to minimize the amount
 * of animation or motion it uses.
 *
 * Implemented with useSyncExternalStore to avoid hydration mismatches
 * and cascading renders.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
