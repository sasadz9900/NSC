import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "muted" | "amber";
}

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default:
      "bg-nsc-slateMoss/70 text-nsc-calcifiedWhite border-nsc-pine/60",
    accent:
      "bg-nsc-emerald/20 text-nsc-bioluminescent border-nsc-emerald/40",
    muted:
      "bg-nsc-obsidian/60 text-nsc-ashMuted border-nsc-slateMoss/40",
    amber:
      "bg-nsc-fossilAmber/15 text-nsc-fossilAmber border-nsc-fossilAmber/30",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono tracking-wider uppercase border",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

