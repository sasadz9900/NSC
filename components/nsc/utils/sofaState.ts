"use client";

import { useSyncExternalStore } from "react";

/**
 * Global reactive coordinator for NSC Sofa mini-game state & navigation locking.
 *
 * When the sofa scene is messy (cushions displaced from their home spots),
 * all navigation to other pages/sections is strictly prevented until the place
 * returns to normal (pillows returned to home).
 */

let isMessyGlobal = false;
const listeners = new Set<() => void>();

export function isSofaMessy(): boolean {
  return isMessyGlobal;
}

export function setSofaMessy(messy: boolean): void {
  if (isMessyGlobal !== messy) {
    isMessyGlobal = messy;
    listeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore listener error
      }
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("nsc:sofa-state-change", {
          detail: { isMessy: messy },
        })
      );
    }
  }
}

export function subscribeSofaMessy(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIsSofaMessy(): boolean {
  return useSyncExternalStore(
    subscribeSofaMessy,
    () => isMessyGlobal,
    () => false
  );
}

/**
 * Trigger the warning dialogue note & highlight drop zones on the Sofa.
 * Called whenever an external navigation attempt is blocked because the sofa is messy.
 */
export function triggerSofaNavWarning(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("nsc:sofa-nav-warning"));
  }
}
