"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const FRAME_DIR = "/assets/nsc/characters/welcome/wave_green_frames";
const IDLE_GIRL_SRC = `${FRAME_DIR}/idle.webp`;
const WAVE_FRAME_COUNT = 60;
const SOURCE_WAVE_FPS = 24; // Exact source video framerate from VIDEO_NOTES.md (2.500s per wave)

const CANVAS_W = 560;
const CANVAS_H = 548;

/**
 * Approved frames from `wave_green_frames/` contain exact bit-identical frames
 * (`wave_00 === idle`, `wave_52 === wave_51`, `wave_56..59 === wave_04..01`).
 * Keeping all 60 timeline slots while sharing decoded image instances cuts network
 * requests cleanly while strictly preserving exact source timing without duplicate drawing.
 */
function resolveCanonicalSource(frameIdx: number): string {
  if (frameIdx <= 0) return IDLE_GIRL_SRC;
  if (frameIdx === 52) return `${FRAME_DIR}/wave_51.webp`;
  if (frameIdx >= 56 && frameIdx <= 59) {
    const mirrorIdx = WAVE_FRAME_COUNT - frameIdx;
    return `${FRAME_DIR}/wave_${String(mirrorIdx).padStart(2, "0")}.webp`;
  }
  return `${FRAME_DIR}/wave_${String(frameIdx).padStart(2, "0")}.webp`;
}

let cachedIdlePromise: Promise<HTMLImageElement | null> | null = null;
let cachedFramesPromise: Promise<(HTMLImageElement | null)[] | null> | null = null;

async function decodeSingleImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return null;
  try {
    const img = new window.Image();
    img.decoding = "async";
    img.src = src;
    if (typeof img.decode === "function") {
      await img.decode();
    } else {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Failed loading ${src}`));
      });
    }
    if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      return null;
    }
    return img;
  } catch {
    return null;
  }
}

function getIdleImage(): Promise<HTMLImageElement | null> {
  if (!cachedIdlePromise) {
    cachedIdlePromise = decodeSingleImage(IDLE_GIRL_SRC);
  }
  return cachedIdlePromise;
}

/**
 * Preloads and decodes all 55 unique approved 560x548 transparent frames ONCE,
 * in gentle concurrency batches so main-thread scrolling and interactions stay silky.
 */
function getDecodedWaveFrames(): Promise<(HTMLImageElement | null)[] | null> {
  if (cachedFramesPromise) return cachedFramesPromise;

  cachedFramesPromise = (async () => {
    try {
      const idleImg = await getIdleImage();
      if (!idleImg) return null;

      const byUrl = new Map<string, HTMLImageElement | null>();
      byUrl.set(IDLE_GIRL_SRC, idleImg);

      const uniqueUrls: string[] = [];
      for (let i = 1; i < WAVE_FRAME_COUNT; i++) {
        const url = resolveCanonicalSource(i);
        if (!byUrl.has(url) && !uniqueUrls.includes(url)) {
          uniqueUrls.push(url);
        }
      }

      // Decode in small concurrency batches of 6 so CPU/network never stalls Hero or scrolling
      const CONCURRENCY = 6;
      let cursor = 0;
      const worker = async () => {
        while (cursor < uniqueUrls.length) {
          const url = uniqueUrls[cursor++];
          const decoded = await decodeSingleImage(url);
          byUrl.set(url, decoded);
        }
      };

      await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

      const frames: (HTMLImageElement | null)[] = Array.from({ length: WAVE_FRAME_COUNT }, (_, i) => {
        const url = resolveCanonicalSource(i);
        return byUrl.get(url) ?? idleImg;
      });

      const validCount = frames.filter((img) => img !== null).length;
      if (validCount === 0) return null;

      return frames;
    } catch {
      return null;
    }
  })();

  return cachedFramesPromise;
}

interface WavingGirlCanvasProps {
  elementId: string;
  wrapperClassName: string;
  wrapperStyle?: React.CSSProperties;
  shadowClassName?: string;
  hasAutoWavedRef: React.MutableRefObject<boolean>;
}

/**
 * High-performance transparent 24 FPS `<canvas>` player backed directly by
 * the 61 approved `/assets/nsc/characters/welcome/wave_green_frames/` assets.
 * - Preloads and decodes frames once cleanly off playback (`0` decode during playback).
 * - Zero React state updates per animation frame; draws ONLY when frame index/image changes.
 * - Zero expensive per-frame CSS blur filters on canvas (uses static ground shadow oval).
 * - Reliable pointer tap/click & keyboard activation with accidental double-trigger protection.
 */
export function WavingGirlCanvas({
  elementId,
  wrapperClassName,
  wrapperStyle,
  hasAutoWavedRef,
}: WavingGirlCanvasProps) {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isCanvasReady, setIsCanvasReady] = useState(false);

  const idleRef = useRef<HTMLImageElement | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[] | null>(null);
  const loadFailedRef = useRef(false);
  const pendingPlayRef = useRef(false);

  const rafIdRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);
  const animStartRef = useRef(-1);
  const lastFrameIdxRef = useRef(-1);
  const lastDrawnImgRef = useRef<HTMLImageElement | null>(null);

  // Instant pointer tap tracking + trailing synthetic click deduplication
  const ptrStateRef = useRef({
    activeId: -1,
    startX: 0,
    startY: 0,
    moved: false,
    skipNextClick: false,
    skipClickAt: 0,
  });

  const paintIdleFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const idle = framesRef.current?.[0] ?? idleRef.current;
    const container = containerRef.current;

    if (canvas && idle && lastDrawnImgRef.current !== idle) {
      const ctx = canvas.getContext("2d", { alpha: true });
      if (ctx) {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(idle, 0, 0, CANVAS_W, CANVAS_H);
        lastDrawnImgRef.current = idle;
      }
    }

    if (container) {
      container.dataset.waving = "false";
      container.dataset.frame = "idle";
    }
  }, []);

  const stopPlaybackLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    isPlayingRef.current = false;
  }, []);

  const startOrRestartWave = useCallback(() => {
    const container = containerRef.current;
    const frames = framesRef.current;
    const canvas = canvasRef.current;

    if (loadFailedRef.current) {
      pendingPlayRef.current = false;
      paintIdleFrame();
      return;
    }

    if (!frames || !canvas) {
      pendingPlayRef.current = true;
      return;
    }

    pendingPlayRef.current = false;
    animStartRef.current = -1;
    lastFrameIdxRef.current = -1;
    isPlayingRef.current = true;

    if (container) {
      container.dataset.waving = "true";
      container.dataset.fps = String(SOURCE_WAVE_FPS);
    }

    if (rafIdRef.current !== null) {
      // Already running: resetting animStartRef + lastFrameIdxRef cleanly restarts from frame 0
      return;
    }

    const tick = (now: number) => {
      const curFrames = framesRef.current;
      const curCanvas = canvasRef.current;
      const curContainer = containerRef.current;

      if (!isPlayingRef.current || !curFrames || !curCanvas) {
        stopPlaybackLoop();
        paintIdleFrame();
        return;
      }

      const ctx = curCanvas.getContext("2d", { alpha: true });
      if (!ctx) {
        stopPlaybackLoop();
        paintIdleFrame();
        return;
      }

      if (animStartRef.current < 0) {
        animStartRef.current = now;
      }

      const elapsedSec = Math.max(0, (now - animStartRef.current) / 1000);
      const rawIdx = Math.floor(elapsedSec * SOURCE_WAVE_FPS);

      if (rawIdx >= WAVE_FRAME_COUNT) {
        stopPlaybackLoop();
        paintIdleFrame();
        return;
      }

      const clampedIdx = Math.max(0, Math.min(WAVE_FRAME_COUNT - 1, rawIdx));
      if (clampedIdx !== lastFrameIdxRef.current) {
        const frameImg = curFrames[clampedIdx] ?? idleRef.current;
        if (frameImg && frameImg !== lastDrawnImgRef.current) {
          ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.drawImage(frameImg, 0, 0, CANVAS_W, CANVAS_H);
          lastDrawnImgRef.current = frameImg;
        }
        lastFrameIdxRef.current = clampedIdx;
        if (curContainer) {
          curContainer.dataset.frame = String(clampedIdx);
        }
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [paintIdleFrame, stopPlaybackLoop]);

  // Preload and decode idle + approved 24 FPS wave frames once on mount
  useEffect(() => {
    let active = true;

    getIdleImage().then((idle) => {
      if (!active || !idle) return;
      idleRef.current = idle;
      paintIdleFrame();
      setIsCanvasReady(true);
    });

    getDecodedWaveFrames().then((frames) => {
      if (!active) return;
      if (!frames) {
        loadFailedRef.current = true;
        pendingPlayRef.current = false;
        if (containerRef.current) {
          containerRef.current.dataset.framesLoaded = "false";
        }
        return;
      }

      framesRef.current = frames;
      if (containerRef.current) {
        containerRef.current.dataset.framesLoaded = "true";
        containerRef.current.dataset.fps = String(SOURCE_WAVE_FPS);
      }

      if (!isPlayingRef.current) {
        paintIdleFrame();
      }
      setIsCanvasReady(true);

      if (pendingPlayRef.current) {
        startOrRestartWave();
      }
    });

    return () => {
      active = false;
      stopPlaybackLoop();
    };
  }, [paintIdleFrame, startOrRestartWave, stopPlaybackLoop]);

  // Auto-wave once when visible mascot enters the viewport on scroll
  useEffect(() => {
    const target = containerRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (hasAutoWavedRef.current) return;
          if (!entry.isIntersecting || entry.intersectionRatio < 0.2) continue;

          // Only let the visible CSS breakpoint sibling trigger (not `hidden`)
          const rect = target.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;

          hasAutoWavedRef.current = true;
          startOrRestartWave();
          observer.disconnect();
          return;
        }
      },
      { threshold: [0.2, 0.45] },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasAutoWavedRef, startOrRestartWave]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const p = ptrStateRef.current;
    p.activeId = e.pointerId;
    p.startX = e.clientX;
    p.startY = e.clientY;
    p.moved = false;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const p = ptrStateRef.current;
    if (e.pointerId !== p.activeId || p.moved) return;
    if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > 12) {
      p.moved = true;
    }
  }, []);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const p = ptrStateRef.current;
      if (e.pointerId !== p.activeId) return;
      p.activeId = -1;
      if (p.moved) return;

      p.skipNextClick = true;
      p.skipClickAt = performance.now();
      startOrRestartWave();
    },
    [startOrRestartWave],
  );

  const handlePointerCancel = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const p = ptrStateRef.current;
    if (e.pointerId === p.activeId) {
      p.activeId = -1;
      p.moved = true;
    }
  }, []);

  const handleClick = useCallback(() => {
    const p = ptrStateRef.current;
    if (p.skipNextClick && performance.now() - p.skipClickAt < 400) {
      p.skipNextClick = false;
      return;
    }
    p.skipNextClick = false;
    startOrRestartWave();
  }, [startOrRestartWave]);

  return (
    <button
      ref={containerRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
      aria-label="NSC Girl mascot — click to wave hello"
      data-nsc-element={elementId}
      data-waving="false"
      data-frame="idle"
      data-frames-loaded="false"
      className={`block p-0 m-0 border-0 bg-transparent appearance-none cursor-pointer select-none pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7C666]/80 rounded-md ${wrapperClassName}`}
      style={{
        ...wrapperStyle,
        touchAction: "manipulation",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <div className="relative w-full aspect-[560/548] pointer-events-none">
        {/* Lightweight static ground shadow (avoids heavy per-frame canvas drop-shadow filter blurs) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[24%] right-[24%] bottom-[2.5%] h-[6%] rounded-[50%] bg-black/45 blur-[5px]"
        />
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="relative z-10 block w-full h-full object-contain pointer-events-none"
        />
        {!isCanvasReady && (
          <Image
            src={IDLE_GIRL_SRC}
            alt="NSC Girl cardboard mascot"
            width={CANVAS_W}
            height={CANVAS_H}
            unoptimized
            priority
            className="absolute inset-0 z-10 block w-full h-full object-contain pointer-events-none"
          />
        )}
      </div>
    </button>
  );
}
