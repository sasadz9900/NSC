import type { GPUTier, WebGLSupportInfo } from "@/types/3d";

/**
 * Validates WebGL and WebGL2 capabilities in the client environment.
 * Safe for server-side execution.
 */
export function checkWebGLSupport(): WebGLSupportInfo {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      isSupported: false,
      isWebGL2: false,
      tier: "medium",
    };
  }

  try {
    const canvas = document.createElement("canvas");
    const gl2 = canvas.getContext("webgl2");
    const gl = (gl2 ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;

    if (!gl) {
      return {
        isSupported: false,
        isWebGL2: false,
        tier: "low",
      };
    }

    const isWebGL2 = Boolean(gl2);

    // Retrieve debug renderer info if available
    let renderer: string | undefined;
    let vendor: string | undefined;
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || undefined;
      vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || undefined;
    }

    // Determine performance tier based on hardware indicators
    const tier = determineGPUTier(gl, isWebGL2, renderer);

    return {
      isSupported: true,
      isWebGL2,
      tier,
      renderer,
      vendor,
    };
  } catch (error) {
    console.warn("WebGL feature detection encountered an error:", error);
    return {
      isSupported: false,
      isWebGL2: false,
      tier: "low",
    };
  }
}

/**
 * Heuristic tier determination for adaptive rendering
 */
function determineGPUTier(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  isWebGL2: boolean,
  renderer?: string
): GPUTier {
  if (!isWebGL2) {
    return "low";
  }

  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;

  const lowPowerKeywords = [
    "intel hd",
    "intel uhd",
    "mali-4",
    "mali-t",
    "adreno 3",
    "adreno 4",
    "adreno 505",
    "adreno 506",
    "powervr",
    "swiftshader",
    "llvmpipe",
    "microsoft basic render",
  ];

  if (renderer) {
    const normalizedRenderer = renderer.toLowerCase();
    const isLowPower = lowPowerKeywords.some((keyword) =>
      normalizedRenderer.includes(keyword)
    );
    if (isLowPower) {
      return "low";
    }
  }

  if (maxTextureSize >= 8192 && cores >= 6) {
    return "high";
  }

  if (maxTextureSize >= 4096 && cores >= 4) {
    return "medium";
  }

  return "low";
}

/**
 * Simple boolean check for quick conditional rendering
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}
