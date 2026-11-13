import React from "react";
import { cn } from "@/lib/utils";
import type { SectionKey } from "@/types/navigation";

export interface SectionWrapperProps
  extends React.HTMLAttributes<HTMLElement> {
  sectionKey: SectionKey;
  order: number;
}

/**
 * Base layout wrapper for narrative sections.
 * Provides standard semantic landmark attributes, data attributes for GSAP ScrollTrigger,
 * and consistent responsive vertical spacing.
 */
export function SectionWrapper({
  sectionKey,
  order,
  className,
  children,
  id,
  ...props
}: SectionWrapperProps) {
  return (
    <section
      id={id || `section-${sectionKey}`}
      data-section-key={sectionKey}
      data-section-order={order}
      className={cn(
        "relative w-full min-h-screen flex flex-col justify-center py-24 sm:py-32",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

