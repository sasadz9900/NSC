import type { ReactNode } from "react";

export type GPUTier = "low" | "medium" | "high";

export interface WebGLSupportInfo {
  isSupported: boolean;
  isWebGL2: boolean;
  tier: GPUTier;
  renderer?: string;
  vendor?: string;
}

export interface CameraSettings {
  fov?: number;
  near?: number;
  far?: number;
  position?: [number, number, number];
}

export interface SceneCanvasProps {
  children?: ReactNode;
  className?: string;
  camera?: CameraSettings;
  fallback?: ReactNode;
  enableDamping?: boolean;
  priorityRendering?: boolean;
}

