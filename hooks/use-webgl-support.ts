"use client";

import { useSyncExternalStore } from "react";
import { checkWebGLSupport } from "@/lib/webgl";
import type { WebGLSupportInfo } from "@/types/3d";

const serverSupport: WebGLSupportInfo = {
  isSupported: false,
  isWebGL2: false,
  tier: "low",
};

let cachedClientSupport: WebGLSupportInfo | null = null;

function getSnapshot(): WebGLSupportInfo {
  if (typeof window === "undefined") return serverSupport;
  if (!cachedClientSupport) {
    cachedClientSupport = checkWebGLSupport();
  }
  return cachedClientSupport;
}

function getServerSnapshot(): WebGLSupportInfo {
  return serverSupport;
}

const emptySubscribe = () => () => {};

/**
 * Hook to inspect WebGL readiness and GPU tier on the client.
 * Uses useSyncExternalStore for render-safe hardware query synchronization.
 */
export function useWebGLSupport(): WebGLSupportInfo & { isChecking: boolean } {
  const support = useSyncExternalStore(
    emptySubscribe,
    getSnapshot,
    getServerSnapshot
  );

  return {
    ...support,
    isChecking: false,
  };
}
