"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";

export interface ScrollProgressOptions {
  triggerRef?: React.RefObject<HTMLElement | null>;
  start?: string;
  end?: string;
}

/**
 * Tracks scroll progress using GSAP ScrollTrigger with automatic lifecycle cleanup.
 */
export function useScrollProgress(options: ScrollProgressOptions = {}) {
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const target = options.triggerRef?.current || document.body;

    const trigger = ScrollTrigger.create({
      trigger: target,
      start: options.start || "top top",
      end: options.end || "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        setProgress(Number(self.progress.toFixed(4)));
      },
    });

    return () => {
      trigger.kill();
    };
  }, [options.triggerRef, options.start, options.end]);

  return progress;
}

