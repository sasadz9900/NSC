/**
 * Design system color and theme token definitions
 */
export type ColorShade = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

export interface BrandPalette {
  primary: string;
  forest: string;
  emerald: string;
  accent: string;
  amber: string;
  sand: string;
  abyss: string;
}

export type ThemeMode = "dark" | "light" | "system";

export interface EasingCurves {
  luxury: string;
  cinematic: string;
  natural: string;
  snappy: string;
}

