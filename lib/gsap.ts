import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Only register plugins on the client side to prevent SSR errors
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);

  // Standardize GSAP animation defaults for the editorial experience
  gsap.defaults({
    ease: "power2.out",
    duration: 0.8,
  });

  // Ensure ScrollTrigger updates properly on resize with debouncing
  ScrollTrigger.config({
    limitCallbacks: true,
    ignoreMobileResize: true,
  });
}

/**
 * Safely creates a GSAP context scoped to a container element.
 * Returns the context and an auto-revert function for React cleanups.
 */
export function createGSAPContext(scope: Element | React.RefObject<Element | null>) {
  const element = "current" in scope ? scope.current : scope;
  if (!element) {
    return {
      ctx: null,
      revert: () => {},
    };
  }

  const ctx = gsap.context(() => {}, element);
  return {
    ctx,
    revert: () => ctx.revert(),
  };
}

/**
 * Utility to refresh all ScrollTrigger instances after dynamic DOM updates.
 */
export function refreshScrollTriggers(): void {
  if (typeof window !== "undefined") {
    ScrollTrigger.refresh();
  }
}

export { gsap, ScrollTrigger };

