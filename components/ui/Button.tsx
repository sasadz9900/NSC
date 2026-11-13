import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    const variants = {
      primary:
        "bg-nsc-emerald text-nsc-calcifiedWhite hover:bg-nsc-foliage active:bg-nsc-pine border border-nsc-emerald/50 shadow-sm",
      secondary:
        "bg-nsc-slateMoss text-nsc-calcifiedWhite hover:bg-nsc-deepForest active:bg-nsc-obsidian border border-nsc-slateMoss",
      outline:
        "bg-transparent text-nsc-calcifiedWhite border border-nsc-slateMoss/80 hover:border-nsc-emerald hover:bg-nsc-slateMoss/30",
      ghost:
        "bg-transparent text-nsc-ashMuted hover:text-nsc-calcifiedWhite hover:bg-nsc-slateMoss/30",
    };

    const sizes = {
      sm: "px-3 py-1.5 text-xs tracking-wider uppercase font-mono",
      md: "px-5 py-2.5 text-sm tracking-wide font-sans",
      lg: "px-7 py-3 text-base tracking-wide font-sans",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-none font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nsc-bioluminescent/50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

