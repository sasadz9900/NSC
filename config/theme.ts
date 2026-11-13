import type { EasingCurves } from "@/types/theme";

/**
 * NSC Brand and Theme Tokens
 *
 * Designed with a cinematic, editorial, and natural science visual philosophy.
 * Avoids generic template gradients and provides deep organic contrast.
 */
export const themeConfig = {
  colors: {
    // Abyssal & Dark Surface Spectrum
    abyss: "#080C0A",
    obsidian: "#0E1411",
    slateMoss: "#151F1B",
    deepForest: "#1C2A24",

    // Natural Science Brand Greens
    pine: "#233B31",
    emerald: "#2F5E48",
    foliage: "#438263",
    bioluminescent: "#34D399",
    vitality: "#4ADE80",

    // Earth & Mineral Accents
    fossilAmber: "#C8955A",
    mineralOchre: "#9C733E",
    lichenGold: "#E0B354",

    // Light Mineral & Text Spectrum
    calcifiedWhite: "#F5F8F6",
    paleStone: "#E5ECE7",
    ashMuted: "#9BA8A0",
    deepSoilMuted: "#5F6E66",
  },

  // Animation Timings & Easing (GSAP & CSS curves)
  easings: {
    // Decelerated curve for luxury editorial element reveals
    luxury: "cubic-bezier(0.16, 1, 0.3, 1)",
    // Smooth cinematic curve for camera movements & scene pans
    cinematic: "cubic-bezier(0.65, 0, 0.35, 1)",
    // Organic natural response curve for interactive hover states
    natural: "cubic-bezier(0.25, 1, 0.5, 1)",
    // Quick feedback for controls and clicks
    snappy: "cubic-bezier(0.2, 0, 0, 1)",
  } as EasingCurves,

  // Duration conventions (in seconds for GSAP / ms for CSS)
  durations: {
    instant: 0.15,
    quick: 0.3,
    normal: 0.6,
    deliberate: 1.0,
    cinematic: 1.6,
    sceneTransition: 2.2,
  },

  // Responsive Breakpoints (matching standard Tailwind)
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    "2xl": 1536,
  },

  // Three.js 3D Rendering Performance Bounds
  rendering: {
    maxDpr: 2,
    fallbackDpr: 1,
    mobileDpr: 1.25,
    fov: 45,
    near: 0.1,
    far: 1000,
  },
} as const;

export type ThemeConfig = typeof themeConfig;

