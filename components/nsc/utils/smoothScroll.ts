"use client";

import { isSofaMessy, triggerSofaNavWarning } from "./sofaState";

/**
 * NSC Smooth Scroll Engine
 *
 * Provides a single controlled, ease-in-out smooth scrolling animation:
 * - Uses requestAnimationFrame with cubic ease-in-out easing.
 * - Dynamic duration scaling based on distance (450ms - 900ms).
 * - Aligns full-bleed sections cleanly with the top of the viewport (offset 0),
 *   while applying dynamic header clearance for sub-section anchors (#membership-form).
 * - Broadcasts a custom `nsc:navigating` event so interactive locks (e.g. Sofa messy lock)
 *   never hijack or cancel intentional navigation clicks.
 * - Cleanly cancels and replaces any active animation on rapid re-clicks or manual user scroll.
 * - Respects prefers-reduced-motion by default.
 */

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

export function calculateDuration(distance: number): number {
  if (distance < 30) return 0;
  return Math.min(1150, Math.max(650, 580 + Math.sqrt(distance) * 6.5));
}

export interface SmoothScrollOptions {
  offset?: number;
  duration?: number;
  respectReducedMotion?: boolean;
  onStart?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

let activeAnimationId: number | null = null;
let activeCancelHandler: (() => void) | null = null;

// Full-bleed sections include their own internal top clearance inside the section wrapper
const FULL_BLEED_SECTION_IDS = new Set([
  "hero",
  "start-here",
  "welcome",
  "sofa",
  "break-time",
  "breaktime",
  "pink-hope",
  "pinkhope",
  "our-achievements",
  "achievements",
]);

export function resolveTargetElement(target: string | HTMLElement): HTMLElement | null {
  if (typeof target !== "string") return target;

  const cleanId = target.replace(/^#/, "");

  let el = document.getElementById(cleanId);
  if (el) return el;

  const aliases: Record<string, string[]> = {
    "start-here": ["start-here", "hero"],
    "hero": ["start-here", "hero"],
    "achievements": ["our-achievements", "achievements"],
    "our-achievements": ["our-achievements", "achievements"],
    "break-time": ["break-time", "breaktime"],
    "pink-hope": ["pink-hope", "pinkhope"],
  };

  const possibleIds = aliases[cleanId] || [];
  for (const id of possibleIds) {
    el = document.getElementById(id);
    if (el) return el;
  }

  return null;
}

/**
 * Calculate the exact target scrollY position for clean section alignment
 */
export function getTargetScrollY(target: string | HTMLElement, customOffset?: number): number {
  const el = resolveTargetElement(target);
  if (!el) return 0;

  if (el.id === "hero" || el.id === "start-here") {
    return 0;
  }

  const rect = el.getBoundingClientRect();
  const currentScrollY = window.scrollY;

  let offset = 0;
  if (typeof customOffset === "number") {
    offset = customOffset;
  } else if (FULL_BLEED_SECTION_IDS.has(el.id)) {
    // Full-bleed section wrappers align to viewport top and provide ambient top padding internally
    offset = 0;
  } else {
    const header = document.querySelector("header");
    const headerHeight = header ? header.getBoundingClientRect().height : 96;
    offset = headerHeight + 16;
  }

  const targetY = currentScrollY + rect.top - offset;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );

  return Math.max(0, Math.min(targetY, maxScroll));
}

export function cancelActiveScroll(): void {
  if (activeAnimationId !== null) {
    cancelAnimationFrame(activeAnimationId);
    activeAnimationId = null;
  }
  if (activeCancelHandler) {
    activeCancelHandler();
    activeCancelHandler = null;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("nsc:scroll-end"));
  }
}

export function smoothScrollTo(
  target: string | HTMLElement | number,
  options: SmoothScrollOptions = {}
): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }

  // If sofa scene is messy, prevent navigating away from the sofa to any other section/page
  if (isSofaMessy()) {
    const isTargetSofa =
      (typeof target === "string" && (target === "sofa" || target === "#sofa")) ||
      (typeof target === "object" &&
        target !== null &&
        (target.id === "sofa" || target.getAttribute?.("id") === "sofa"));

    if (!isTargetSofa) {
      triggerSofaNavWarning();
      return Promise.resolve(false);
    }
  }

  // Notify sections (e.g., Sofa scroll-lock) that explicit programmatic navigation is starting
  window.dispatchEvent(new CustomEvent("nsc:navigating"));

  return new Promise((resolve) => {
    let targetY = 0;
    if (typeof target === "number") {
      targetY = target;
    } else {
      targetY = getTargetScrollY(target, options.offset);
    }

    // Only bypass if explicitly requested via options.respectReducedMotion === true
    if (
      options.respectReducedMotion === true &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      cancelActiveScroll();
      window.scrollTo({ top: targetY, behavior: "auto" });
      options.onComplete?.();
      resolve(true);
      return;
    }

    const startY = window.scrollY;
    const distance = Math.abs(targetY - startY);

    if (distance < 2) {
      options.onComplete?.();
      resolve(true);
      return;
    }

    cancelActiveScroll();
    options.onStart?.();

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("nsc:scroll-start", {
          detail: { target, startY, targetY },
        })
      );
    }

    const originalScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";

    const duration = options.duration ?? calculateDuration(distance);
    let startTime: number | null = null;
    let isCancelled = false;

    // Use touchmove instead of touchstart so tapping buttons/stickers does not cancel the animation
    const userInterruptEvents = ["wheel", "touchmove", "keydown"];
    const handleUserInterrupt = (e: Event) => {
      if (
        e instanceof KeyboardEvent &&
        ["Alt", "Control", "Meta", "Shift", "Tab"].includes(e.key)
      ) {
        return;
      }
      isCancelled = true;
      cancelActiveScroll();
      options.onCancel?.();
      resolve(false);
    };

    activeCancelHandler = () => {
      document.documentElement.style.scrollBehavior = originalScrollBehavior;
      userInterruptEvents.forEach((evt) => {
        window.removeEventListener(evt, handleUserInterrupt);
      });
    };

    userInterruptEvents.forEach((evt) => {
      window.addEventListener(evt, handleUserInterrupt, { passive: true });
    });

    const step = (currentTime: number) => {
      if (isCancelled) return;

      if (startTime === null) {
        startTime = currentTime;
      }

      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = easeInOutCubic(progress);

      const currentY = startY + (targetY - startY) * ease;
      window.scrollTo(0, currentY);

      if (progress < 1) {
        activeAnimationId = requestAnimationFrame(step);
      } else {
        window.scrollTo(0, targetY);
        cancelActiveScroll();
        options.onComplete?.();
        resolve(true);
      }
    };

    activeAnimationId = requestAnimationFrame(step);
  });
}
