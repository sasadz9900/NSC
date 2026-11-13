"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";

interface ChromaVideoCanvasProps {
  onJourneyClick?: () => void;
  className?: string;
  initialMode?: "A" | "B" | "C" | "D";
}

// 37 Dense Horizontal Directional Poses (00 = Far Left, 18 = Center Neutral, 36 = Far Right)
const DENSE_TRACKING_FRAMES = Array.from({ length: 37 }, (_, i) => {
  const pad = i.toString().padStart(2, "0");
  return `/assets/nsc/frames/dense_pose_${pad}.webp`;
});

// Legacy 7 Poses (for isolated Condition C benchmark)
const LEGACY_POSES = [
  { id: "left_3", src: "/assets/nsc/frames/pose_left_3.webp", offset: -3 },
  { id: "left_2", src: "/assets/nsc/frames/pose_left_2.webp", offset: -2 },
  { id: "left_1", src: "/assets/nsc/frames/pose_left_1.webp", offset: -1 },
  { id: "center", src: "/assets/nsc/frames/pose_center.webp", offset: 0 },
  { id: "right_1", src: "/assets/nsc/frames/pose_right_1.webp", offset: 1 },
  { id: "right_2", src: "/assets/nsc/frames/pose_right_2.webp", offset: 2 },
  { id: "right_3", src: "/assets/nsc/frames/pose_right_3.webp", offset: 3 },
] as const;

const NOD_POSE_SRC = "/assets/nsc/frames/pose_nod.webp";

// 15 Welcoming celebration animation frames
const WELCOME_FRAMES = Array.from({ length: 15 }, (_, i) => {
  const pad = i.toString().padStart(2, "0");
  return `/assets/nsc/frames/welcome_${pad}.webp`;
});

export interface PerfStats {
  fps: number;
  avgFrameTime: number;
  frameTimeVariance: number;
  droppedFrames: number;
  totalFrames: number;
  avgDrawDuration: number;
  lastDrawDuration: number;
  poseSwitches: number;
  currentPose: number;
  mode: string;
  decodeDurationMs: number;
  isLoaded: boolean;
}

export function ChromaVideoCanvas({
  onJourneyClick,
  className = "",
  initialMode = "D",
}: ChromaVideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active benchmark mode:
  // 'A' = Static PNG fallback
  // 'B' = 1-Frame Canvas loop
  // 'C' = 7-Pose Canvas tracking
  // 'D' = 37-Dense Poses + dirty-check (Default & Recommended)
  const [activeMode, setActiveMode] = useState<"A" | "B" | "C" | "D">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlMode = params.get("mode")?.toUpperCase();
      if (urlMode === "A" || urlMode === "B" || urlMode === "C" || urlMode === "D") {
        return urlMode;
      }
    }
    return initialMode;
  });
  const activeModeRef = useRef<"A" | "B" | "C" | "D">(activeMode);

  // Pre-decoded Image elements stored in memory
  const denseImagesRef = useRef<HTMLImageElement[]>([]);
  const legacyImagesRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const nodImageRef = useRef<HTMLImageElement | null>(null);
  const downImageRef = useRef<HTMLImageElement | null>(null);
  const welcomeImagesRef = useRef<HTMLImageElement[]>([]);

  const [isAssetsLoaded, setIsAssetsLoaded] = useState(false);
  const isAssetsLoadedRef = useRef(false);
  const [decodeDuration, setDecodeDuration] = useState<number>(0);


  // Performance HUD state
  const [showPerfHud, setShowPerfHud] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("perf") === "true") {
        return true;
      }
    }
    return false;
  });
  const [liveStats, setLiveStats] = useState<PerfStats | null>(null);

  // Interaction & Tracking state stored strictly in REFS for 0 React re-renders during tracking
  const pointerXRef = useRef<number>(0.5); // 0.0 (left) to 1.0 (right), 0.5 is center
  const pointerYRef = useRef<number>(0.5); // 0.0 (top) to 1.0 (bottom), 0.5 is center
  const targetIndexRef = useRef<number>(18);
  const currentInterpolatedIndexRef = useRef<number>(18); // Floating point continuous offset
  const currentInterpolatedYRef = useRef<number>(0.5);
  const prevDrawnImageRef = useRef<HTMLImageElement | null>(null);

  const isWelcomingRef = useRef<boolean>(false);
  const welcomeFrameIdxRef = useRef<number>(0);
  const lastWelcomeTickRef = useRef<number>(0);

  const rafIdRef = useRef<number | null>(null);
  const isVisibleRef = useRef<boolean>(true);

  // Real-time Instrumentation Metrics
  const perfMetricsRef = useRef({
    frameTimestamps: [] as number[],
    frameIntervals: [] as number[],
    drawDurations: [] as number[],
    droppedFrames: 0,
    totalFrames: 0,
    poseSwitches: 0,
    lastPoseIndex: 18,
    lastDrawDuration: 0,
    decodeDurationMs: 0,
  });

  // Keep activeModeRef synced
  useEffect(() => {
    activeModeRef.current = activeMode;
    prevDrawnImageRef.current = null; // force redraw on mode change
  }, [activeMode]);

  // Progressive asset preloader: loads neutral center frame and sign nod pose first for instant 0ms interactivity
  useEffect(() => {
    let mounted = true;
    const startDecode = performance.now();

    const loadAndDecodeImage = async (src: string): Promise<HTMLImageElement> => {
      const img = new window.Image();
      img.src = src;
      try {
        await img.decode();
      } catch {
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }
      return img;
    };

    // Priority 1: Load center frame (dense_pose_18) and sign nod pose FIRST
    loadAndDecodeImage(DENSE_TRACKING_FRAMES[18])
      .then((img) => {
        if (!mounted) return;
        denseImagesRef.current[18] = img;
        isAssetsLoadedRef.current = true;
        setIsAssetsLoaded(true);
        const initialDecodeTime = performance.now() - startDecode;
        setDecodeDuration(initialDecodeTime);
        perfMetricsRef.current.decodeDurationMs = initialDecodeTime;
      })
      .catch((err) => {
        console.warn("Failed to load initial center frame:", err);
      });

    loadAndDecodeImage(NOD_POSE_SRC).then((img) => {
      if (!mounted) return;
      nodImageRef.current = img;
    });

    // Preload downward looking pose (pose_down.webp)
    loadAndDecodeImage("/assets/nsc/frames/pose_down.webp").then((img) => {
      if (!mounted) return;
      downImageRef.current = img;
    });

    // Priority 2: Preload remaining dense tracking frames (0..36) in parallel
    DENSE_TRACKING_FRAMES.forEach((src, idx) => {
      if (idx === 18) return;
      loadAndDecodeImage(src).then((img) => {
        if (!mounted) return;
        denseImagesRef.current[idx] = img;
      });
    });

    // Priority 4: Preload legacy frames for benchmarking
    LEGACY_POSES.forEach((pose) => {
      loadAndDecodeImage(pose.src).then((img) => {
        if (!mounted) return;
        legacyImagesRef.current.set(pose.offset, img);
      });
    });

    // Priority 5: Lazily load 15 welcome animation frames during browser idle time
    const loadWelcomeFrames = () => {
      WELCOME_FRAMES.forEach((src, idx) => {
        loadAndDecodeImage(src).then((img) => {
          if (!mounted) return;
          welcomeImagesRef.current[idx] = img;
        });
      });
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      window.requestIdleCallback(loadWelcomeFrames);
    } else {
      setTimeout(loadWelcomeFrames, 800);
    }

    return () => {
      mounted = false;
    };
  }, []);

  // Resilient dense frame lookup: picks closest available loaded frame to prevent any visual jumps
  const getClosestDenseFrame = useCallback((targetIdx: number): HTMLImageElement | null => {
    if (denseImagesRef.current[targetIdx]) {
      return denseImagesRef.current[targetIdx];
    }
    for (let offset = 1; offset <= 36; offset++) {
      const left = targetIdx - offset;
      if (left >= 0 && denseImagesRef.current[left]) {
        return denseImagesRef.current[left];
      }
      const right = targetIdx + offset;
      if (right <= 36 && denseImagesRef.current[right]) {
        return denseImagesRef.current[right];
      }
    }
    return denseImagesRef.current[18] || null;
  }, []);

  // GLOBAL Pointer Event Handling (Tracks mouse across the entire Hero viewport)
  useEffect(() => {
    const handlePointerMove = (e: MouseEvent | PointerEvent | TouchEvent) => {
      if (isWelcomingRef.current) return;

      let clientX = 0;
      let clientY = 0;
      if ("clientX" in e) {
        clientX = e.clientX;
        clientY = e.clientY;
      } else if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        return;
      }

      // Calculate normalized cursor coordinates relative to the HERO container bounds
      const heroEl = document.getElementById("hero");
      const rect = heroEl
        ? heroEl.getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

      const nx =
        rect.width > 0
          ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
          : 0.5;

      const ny =
        rect.height > 0
          ? Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
          : 0.5;

      pointerXRef.current = nx;
      pointerYRef.current = ny;

      if (activeModeRef.current === "C") {
        // Legacy: map 0.0..1.0 to -3..+3
        targetIndexRef.current = (nx - 0.5) * 6;
      } else {
        // Dense: map 0.0..1.0 to 0..36 (center is 18)
        targetIndexRef.current = nx * 36;
      }
    };

    const handlePointerLeave = (e: MouseEvent | PointerEvent) => {
      // Smoothly return character to neutral center ONLY when pointer genuinely exits the window boundaries
      if (
        e.clientX <= 0 ||
        e.clientX >= window.innerWidth ||
        e.clientY <= 0 ||
        e.clientY >= window.innerHeight
      ) {
        pointerXRef.current = 0.5;
        pointerYRef.current = 0.5;
        if (activeModeRef.current === "C") {
          targetIndexRef.current = 0;
        } else {
          targetIndexRef.current = 18;
        }
      }
    };

    // Toggle HUD via Shift+P
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P") {
        setShowPerfHud((prev) => !prev);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("mouseleave", handlePointerLeave, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("mouseleave", handlePointerLeave);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Visibility Optimization (Pause 60fps loop when Hero is scrolled out of viewport)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisibleRef.current = entry.isIntersecting;
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Expose global window.__NSC_PERF__ for automated test suites and benchmarks
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as { __NSC_PERF__: unknown }).__NSC_PERF__ = {
        getStats: (): PerfStats => {
          const m = perfMetricsRef.current;
          const intervals = m.frameIntervals;
          const count = intervals.length;

          let avgInterval = 16.67;
          let variance = 0;
          if (count > 0) {
            avgInterval = intervals.reduce((a, b) => a + b, 0) / count;
            const sumSquaredDiff = intervals.reduce(
              (acc, v) => acc + Math.pow(v - avgInterval, 2),
              0
            );
            variance = Math.sqrt(sumSquaredDiff / count);
          }

          const fps = avgInterval > 0 ? Math.min(60, 1000 / avgInterval) : 60;
          const avgDraw =
            m.drawDurations.length > 0
              ? m.drawDurations.reduce((a, b) => a + b, 0) / m.drawDurations.length
              : 0;

          return {
            fps: Number(fps.toFixed(1)),
            avgFrameTime: Number(avgInterval.toFixed(2)),
            frameTimeVariance: Number(variance.toFixed(2)),
            droppedFrames: m.droppedFrames,
            totalFrames: m.totalFrames,
            avgDrawDuration: Number(avgDraw.toFixed(3)),
            lastDrawDuration: Number(m.lastDrawDuration.toFixed(3)),
            poseSwitches: m.poseSwitches,
            currentPose: m.lastPoseIndex,
            mode: activeModeRef.current,
            decodeDurationMs: Number(m.decodeDurationMs.toFixed(1)),
            isLoaded: isAssetsLoadedRef.current,
          };
        },
        reset: () => {
          perfMetricsRef.current.frameTimestamps = [];
          perfMetricsRef.current.frameIntervals = [];
          perfMetricsRef.current.drawDurations = [];
          perfMetricsRef.current.droppedFrames = 0;
          perfMetricsRef.current.totalFrames = 0;
          perfMetricsRef.current.poseSwitches = 0;
        },
        setMode: (mode: "A" | "B" | "C" | "D") => {
          setActiveMode(mode);
        },
      };
    }
  }, []);

  // Periodic state update for HUD (every 250ms, decoupled from 60fps render loop)
  useEffect(() => {
    if (!showPerfHud) return;
    const interval = setInterval(() => {
      const perfAPI = (window as unknown as { __NSC_PERF__?: { getStats: () => PerfStats } })
        .__NSC_PERF__;
      if (perfAPI) {
        setLiveStats(perfAPI.getStats());
      }
    }, 250);
    return () => clearInterval(interval);
  }, [showPerfHud]);

  // Main 60 FPS Canvas Render Loop
  useEffect(() => {
    if (!isAssetsLoaded) return;
    if (activeMode === "A") return; // Condition A: Static fallback, no render loop

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // Fixed internal resolution matching extracted frames (1280x720)
    canvas.width = 1280;
    canvas.height = 720;

    let lastTimestamp = performance.now();

    const render = (timestamp: number) => {
      // 1. Performance Instrumentation: Measure Frame Interval & Variance
      const delta = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      const m = perfMetricsRef.current;
      m.totalFrames++;

      if (delta > 0 && delta < 500) {
        m.frameIntervals.push(delta);
        if (m.frameIntervals.length > 60) m.frameIntervals.shift();

        // Dropped frame threshold (> 19.5ms on a 60Hz display)
        if (delta > 19.5) {
          m.droppedFrames++;
        }
      }

      if (isVisibleRef.current) {
        let activeImage: HTMLImageElement | null = null;
        let poseIndex = 18;

        if (isWelcomingRef.current) {
          // Play welcoming sequence at ~16 fps (every 62ms)
          if (timestamp - lastWelcomeTickRef.current > 62) {
            welcomeFrameIdxRef.current++;
            lastWelcomeTickRef.current = timestamp;

            if (welcomeFrameIdxRef.current >= WELCOME_FRAMES.length) {
              isWelcomingRef.current = false;
              welcomeFrameIdxRef.current = 0;
            }
          }
          activeImage = welcomeImagesRef.current[welcomeFrameIdxRef.current] || null;
          poseIndex = -99;
        } else if (activeModeRef.current === "B") {
          // Condition B: Single frame fixed render
          activeImage = denseImagesRef.current[18] || null;
          poseIndex = 18;
        } else if (activeModeRef.current === "C") {
          // Condition C: Legacy 7 poses with snap
          const target = targetIndexRef.current;
          currentInterpolatedIndexRef.current +=
            (target - currentInterpolatedIndexRef.current) * 0.14;
          const rounded = Math.max(
            -3,
            Math.min(3, Math.round(currentInterpolatedIndexRef.current))
          );
          poseIndex = rounded;
          activeImage =
            legacyImagesRef.current.get(rounded) ||
            legacyImagesRef.current.get(0) ||
            null;
        } else {
          // Condition D: 37 Dense Directional Poses with continuous Spring/Lerp
          const target = targetIndexRef.current; // 0 to 36
          // Smooth Lerp factor: 0.22 provides an instantaneous, responsive feel with zero jitter
          currentInterpolatedIndexRef.current +=
            (target - currentInterpolatedIndexRef.current) * 0.22;

          const rounded = Math.max(
            0,
            Math.min(36, Math.round(currentInterpolatedIndexRef.current))
          );
          poseIndex = rounded;
          activeImage = getClosestDenseFrame(rounded);

          // Authentic Downward Gaze: when cursor moves down towards the sign or bottom of the screen,
          // activate pose_down.webp so NSC Girl physically tilts her head down and looks right at the sign/cursor!
          const normYVal = currentInterpolatedYRef.current;
          const centerDist = Math.abs(rounded - 18);
          if (normYVal > 0.52 && centerDist <= 9 && downImageRef.current) {
            activeImage = downImageRef.current;
            poseIndex = -10;
          }
        }

        // Track pose switch frequency
        if (poseIndex !== m.lastPoseIndex) {
          m.poseSwitches++;
          m.lastPoseIndex = poseIndex;
        }

        // 2. High-Performance Canvas Redraw with Dirty-Checking:
        // If active image has not changed, SKIP the clear & draw!
        // This drops idle CPU/GPU consumption to absolute 0.
        if (activeImage && activeImage !== prevDrawnImageRef.current) {
          const t0 = performance.now();
          ctx.clearRect(0, 0, 1280, 720);
          ctx.drawImage(activeImage, 0, 0, 1280, 720);
          const drawDuration = performance.now() - t0;

          m.lastDrawDuration = drawDuration;
          m.drawDurations.push(drawDuration);
          if (m.drawDurations.length > 60) m.drawDurations.shift();

          prevDrawnImageRef.current = activeImage;
        }

        // 3. Smooth 2D Vertical Pitch / Depth Tracking:
        // Eye-level / Face-to-Face neutral line is at normY = 0.42
        // When cursor is above 0.42: head tilts up smoothly towards the sun/sky.
        // In the middle (0.38 - 0.48): face-to-face eye contact.
        // When cursor moves below 0.48: head tilts down and translates slightly towards the sign.
        currentInterpolatedYRef.current +=
          (pointerYRef.current - currentInterpolatedYRef.current) * 0.18;
        const normY = currentInterpolatedYRef.current; // 0.0 (top) to 1.0 (bottom)
        const pitchDeg = (normY - 0.42) * -12.0;
        const translateYPx = (normY - 0.42) * 16.0;
        canvas.style.transformOrigin = "50% 65%";
        canvas.style.transform = `perspective(1000px) rotateX(${pitchDeg.toFixed(2)}deg) translateY(${translateYPx.toFixed(1)}px)`;
      }

      rafIdRef.current = requestAnimationFrame(render);
    };

    rafIdRef.current = requestAnimationFrame(render);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [isAssetsLoaded, activeMode, getClosestDenseFrame]);

  // Handle "Start the Journey" Click
  const handleSignClick = useCallback(() => {
    if (isWelcomingRef.current) return;

    // Trigger welcoming animation
    isWelcomingRef.current = true;
    welcomeFrameIdxRef.current = 0;
    lastWelcomeTickRef.current = performance.now();

    // Trigger smooth scroll & chapter reveal
    if (onJourneyClick) {
      onJourneyClick();
    }
  }, [onJourneyClick]);

  return (
    <div
      className={`relative w-full max-w-[1100px] aspect-[16/9] mx-auto select-none pointer-events-none ${className}`}
    >
      {/* 
        High-Performance 60 FPS 2D Canvas Display
        Renders pre-decoded transparent WebP frames with sub-millisecond execution.
      */}
      {activeMode !== "A" ? (
        <canvas
          ref={canvasRef}
          className={`w-full h-full object-contain pointer-events-none transition-opacity duration-300 ${isAssetsLoaded ? "opacity-100" : "opacity-0"
            }`}
        />
      ) : (
        /* Condition A: Static PNG character */
        <div className="w-full h-full flex items-center justify-center pointer-events-none">
          <Image
            src="/assets/nsc/Cardboard Robot Girl’s Journey Sign.png"
            alt="NSC Girl with Start the Journey Sign (Static Benchmark)"
            width={1536}
            height={1024}
            priority
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Instant Fallback Cutout (While assets load or on Condition A) */}
      {!isAssetsLoaded && activeMode !== "A" && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Image
            src="/assets/nsc/Cardboard Robot Girl’s Journey Sign.png"
            alt="NSC Girl with Start the Journey Sign"
            width={1536}
            height={1024}
            priority
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* 
        The "Start the Journey" Sign is the primary clickable target.
        Has pointer-events-auto to receive clicks and subtle nod hover feedback.
      */}
      <button
        type="button"
        onClick={handleSignClick}
        aria-label="Start the Journey"
        className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[68%] max-w-[760px] h-[36%] z-30 cursor-pointer rounded-2xl focus-visible:outline-none transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] pointer-events-auto"
      />

      {/* Development Performance HUD Overlay */}
      {showPerfHud && (
        <div
          role="region"
          aria-label="NSC Real-Time Performance Monitor"
          className="absolute -top-12 left-0 right-0 sm:left-2 sm:right-auto z-40 bg-black/85 backdrop-blur-md text-emerald-400 border border-emerald-500/30 rounded-lg p-2.5 shadow-xl text-xs font-mono select-none pointer-events-auto"
        >
          <div className="flex items-center justify-between gap-3 border-b border-emerald-500/20 pb-1 mb-1.5">
            <span className="font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              NSC PERF MONITOR
            </span>
            <div className="flex items-center gap-1">
              {(["A", "B", "C", "D"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveMode(mode)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${activeMode === mode
                      ? "bg-emerald-500 text-black"
                      : "bg-white/10 text-white/70 hover:bg-white/20"
                    }`}
                  title={`Mode ${mode}: ${mode === "A"
                      ? "Static PNG"
                      : mode === "B"
                        ? "1-Frame Loop"
                        : mode === "C"
                          ? "7 Legacy Poses"
                          : "37 Dense Poses (Optimized)"
                    }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[11px]">
            <div>
              <span className="text-white/60">FPS: </span>
              <span
                className={`font-bold ${(liveStats?.fps ?? 60) >= 58
                    ? "text-emerald-400"
                    : (liveStats?.fps ?? 60) >= 45
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
              >
                {liveStats?.fps ?? 60.0}
              </span>
            </div>
            <div>
              <span className="text-white/60">Frame Δ: </span>
              <span className="text-white">
                {liveStats?.avgFrameTime ?? 16.67}ms (±{liveStats?.frameTimeVariance ?? 0.2}ms)
              </span>
            </div>
            <div>
              <span className="text-white/60">Draw: </span>
              <span className="text-emerald-300">
                {liveStats?.lastDrawDuration ?? 0.05}ms
              </span>
            </div>
            <div>
              <span className="text-white/60">Dropped: </span>
              <span
                className={
                  (liveStats?.droppedFrames ?? 0) === 0
                    ? "text-emerald-400"
                    : "text-amber-400"
                }
              >
                {liveStats?.droppedFrames ?? 0}
              </span>
            </div>
            <div>
              <span className="text-white/60">Pose: </span>
              <span className="text-cyan-300">
                {liveStats?.currentPose !== undefined && liveStats.currentPose >= 0
                  ? `#${liveStats.currentPose} (${activeMode === "D"
                    ? liveStats.currentPose < 18
                      ? "Left"
                      : liveStats.currentPose === 18
                        ? "Center"
                        : "Right"
                    : liveStats.currentPose < 0
                      ? "Left"
                      : liveStats.currentPose === 0
                        ? "Center"
                        : "Right"
                  })`
                  : liveStats?.currentPose === -1
                    ? "Nodding"
                    : "Welcome"}
              </span>
            </div>
            <div>
              <span className="text-white/60">Switches: </span>
              <span className="text-white">{liveStats?.poseSwitches ?? 0}</span>
            </div>
            <div className="col-span-2">
              <span className="text-white/60">Pre-decode: </span>
              <span className="text-emerald-400">
                {decodeDuration > 0 ? `${decodeDuration.toFixed(0)}ms` : "Done"} (GPU Cached)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
