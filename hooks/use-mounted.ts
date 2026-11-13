"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Standard utility hook to prevent hydration mismatches for browser-only components.
 * Utilizes React's useSyncExternalStore to eliminate cascading re-renders.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
