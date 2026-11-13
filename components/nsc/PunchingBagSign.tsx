"use client";

import React, { useCallback, useEffect, useRef } from "react";
import Image from "next/image";

const DEFAULT_PIVOT_X = 0.3987; // 39.87% wooden sign pivot from ASSET_GUIDE.md
const DEFAULT_PIVOT_Y = 0.0057; // 0.57% wooden sign pivot from ASSET_GUIDE.md
const DEFAULT_SIGN_SRC = "/assets/nsc/objects/wooden-sign-hanging.webp";
const DEFAULT_SIGN_ALT = "Natural Sciences Club hanging wooden sign";
const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

interface PunchingBagSignProps {
  controlId: string;
  ariaLabel: string;
  anchorClassName: string;
  anchorStyle?: React.CSSProperties;
  buttonClassName?: string;
  imageClassName?: string;
  isAutoSwinging: boolean;
  /** Hanging pivot horizontal ratio inside anchor box [0..1] (defaults to wooden sign 0.3987) */
  pivotXRatio?: number;
  /** Hanging pivot vertical ratio inside anchor box [0..1] (defaults to wooden sign 0.0057) */
  pivotYRatio?: number;
  /** Optional starting swing direction (1 or -1) for independent sibling objects */
  initialPushParity?: 1 | -1;
  /** Object image asset props (default to the wooden club sign) */
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Computes pointer angle (deg) around the fixed rope anchor.
 * Positive CSS rotate(+deg) swings the lower slats to viewer-left (-X),
 * so angleDeg = -atan2(dx, dy) aligns 1:1 with user horizontal drag.
 */
function pointerAngleFromPivot(
  clientX: number,
  clientY: number,
  pivotX: number,
  pivotY: number,
): number {
  return -Math.atan2(clientX - pivotX, Math.max(12, clientY - pivotY)) * RAD_TO_DEG;
}

function softClampAngle(deg: number, maxDeg: number = 44): number {
  const linearZone = maxDeg * 0.68;
  const abs = Math.abs(deg);
  if (abs <= linearZone) return deg;
  const excess = abs - linearZone;
  const tail = (maxDeg - linearZone) * Math.tanh(excess / (maxDeg - linearZone));
  return Math.sign(deg) * (linearZone + tail);
}

/**
 * Self-sustaining nonlinear wooden hanging sign physics around fixed rope pivot `39.87% 0.57%`.
 * - Enters a continuous gentle ~10deg pendulum swing automatically when `#welcome` is visible.
 * - Gradually settles when `#welcome` scrolls out of view, and resumes smoothly on return.
 * - Supports push clicks/taps and pointer drag/release to build punching-bag momentum (~26-42deg)
 *   before decaying organically back to its gentle ~10deg automatic pendulum swing.
 * - Strictly guarantees zero duplicate rAF loops and zero translation/layout shift of the pivot.
 */
export function PunchingBagSign({
  controlId,
  ariaLabel,
  anchorClassName,
  anchorStyle,
  buttonClassName = "",
  imageClassName = "",
  isAutoSwinging,
  pivotXRatio = DEFAULT_PIVOT_X,
  pivotYRatio = DEFAULT_PIVOT_Y,
  initialPushParity = 1,
  imageSrc = DEFAULT_SIGN_SRC,
  imageAlt = DEFAULT_SIGN_ALT,
  imageWidth = 301,
  imageHeight = 353,
}: PunchingBagSignProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const rotatorRef = useRef<HTMLButtonElement | null>(null);
  const isAutoSwingingRef = useRef(isAutoSwinging);
  const pivotOriginCss = `${(pivotXRatio * 100).toFixed(2)}% ${(pivotYRatio * 100).toFixed(2)}%`;

  const stateRef = useRef({
    angle: 0, // deg
    velocity: 0, // deg / s
    phaseTime: 0, // s for subtle organic grain asymmetry
    rafId: null as number | null,
    lastStepTime: 0,
    pushParity: initialPushParity as number,

    // Active drag tracking
    isDragging: false,
    pointerId: -1,
    pivotX: 0,
    pivotY: 0,
    anchorHeight: 350,
    dragStartPointerAngle: 0,
    dragStartSignAngle: 0,
    dragStartX: 0,
    dragStartY: 0,
    maxTravelPx: 0,
    maxDragDeltaDeg: 0,
    lastDragAngle: 0,
    lastDragTime: 0,
    trackedDragVelocity: 0,
    lastPointerUpTime: 0,
  });

  useEffect(() => {
    isAutoSwingingRef.current = isAutoSwinging;
  }, [isAutoSwinging]);

  const applyTransform = useCallback((deg: number) => {
    const el = rotatorRef.current;
    if (!el) return;
    el.style.transform = deg === 0 ? "" : `rotate(${deg.toFixed(3)}deg)`;
  }, []);

  const stopPhysicsLoop = useCallback(() => {
    const s = stateRef.current;
    if (s.rafId !== null) {
      cancelAnimationFrame(s.rafId);
      s.rafId = null;
    }
  }, []);

  const isVisibleInstance = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return false;
    const rect = anchor.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }, []);

  const ensurePhysicsLoop = useCallback(() => {
    const s = stateRef.current;
    if (s.rafId !== null || s.isDragging) return;
    if (!isVisibleInstance()) return;

    s.lastStepTime = performance.now();

    const step = (now: number) => {
      const target = rotatorRef.current;
      if (!target || s.isDragging || !isVisibleInstance()) {
        s.rafId = null;
        return;
      }

      // Clamp step against background tab throttling while keeping pendulum cadence smooth
      const dt = Math.min(0.032, Math.max(0.001, (now - s.lastStepTime) / 1000));
      s.lastStepTime = now;
      s.phaseTime += dt;

      const reduced = prefersReducedMotion();
      const autoActive = isAutoSwingingRef.current;
      const omega = reduced ? 2.25 : 2.65; // ~2.37s natural hanging-sign period
      const targetAmpDeg = autoActive ? (reduced ? 8.2 : 10.0) : 0;
      const targetEnergy = 0.5 * omega * omega * targetAmpDeg * targetAmpDeg;

      // Soft startup seed when resuming auto-swing from exact zero rest
      if (autoActive && Math.abs(s.angle) < 0.25 && Math.abs(s.velocity) < 0.6) {
        s.velocity = s.pushParity * (reduced ? 11.0 : 14.0);
        s.pushParity *= -1;
      }

      // Sub-step integration (2x) keeps high-amplitude + steady-state energy accurate
      const subDt = dt * 0.5;
      for (let stepIdx = 0; stepIdx < 2; stepIdx++) {
        const rad = s.angle * DEG_TO_RAD;
        // Nonlinear pendulum gravity + tiny rope-grain twist asymmetry for organic non-robotic feel
        const gravityRestoring =
          -(omega * omega) * RAD_TO_DEG * Math.sin(rad) * (1 + 0.035 * Math.sin(rad));

        const energy = 0.5 * omega * omega * s.angle * s.angle + 0.5 * s.velocity * s.velocity;
        let dampingCoeff: number;
        let ropeFriction = 0;

        if (targetEnergy > 0) {
          if (energy <= targetEnergy) {
            // Smooth energy pumping toward target steady amplitude (~10deg)
            dampingCoeff = -1.15 * (1 - energy / targetEnergy);
          } else {
            // Smooth positive damping from interaction impulses back down into gentle ~10deg cruise
            dampingCoeff = 0.78 * ((energy - targetEnergy) / (energy + 0.35 * targetEnergy));
          }
        } else {
          // Off-screen: gradually settle cleanly back to rest (0deg) and halt loop
          dampingCoeff = 1.55;
          ropeFriction = Math.abs(s.velocity) > 0.5 ? Math.sign(s.velocity) * 2.2 : 0;
        }

        const dirAsymmetry = s.velocity >= 0 ? 1.0 : 1.05;
        const accel = gravityRestoring - dampingCoeff * dirAsymmetry * s.velocity - ropeFriction;

        s.velocity += accel * subDt;
        s.angle = softClampAngle(s.angle + s.velocity * subDt, 44);
      }

      // Halt loop cleanly when off-screen and settled at rest
      if (!autoActive && Math.abs(s.angle) < 0.16 && Math.abs(s.velocity) < 0.85) {
        s.angle = 0;
        s.velocity = 0;
        s.rafId = null;
        target.style.transform = "";
        return;
      }

      const speedNorm = Math.min(1, Math.abs(s.velocity) / 90);
      const flutterDeg = reduced ? 0 : Math.sin(s.phaseTime * 7.8) * 0.25 * speedNorm;
      target.style.transform = `rotate(${(s.angle + flutterDeg).toFixed(3)}deg)`;
      s.rafId = requestAnimationFrame(step);
    };

    s.rafId = requestAnimationFrame(step);
  }, [isVisibleInstance]);

  // Synchronize loop lifecycle with viewport visibility & breakpoint changes
  useEffect(() => {
    if (isAutoSwinging) {
      ensurePhysicsLoop();
    } else if (stateRef.current.rafId !== null) {
      // Existing loop naturally settles to 0 and stops itself when off-screen
    }
  }, [isAutoSwinging, ensurePhysicsLoop]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      if (!isVisibleInstance()) {
        stopPhysicsLoop();
        stateRef.current.angle = 0;
        stateRef.current.velocity = 0;
        applyTransform(0);
      } else if (isAutoSwingingRef.current) {
        ensurePhysicsLoop();
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      stopPhysicsLoop();
    };
  }, [applyTransform, ensurePhysicsLoop, isVisibleInstance, stopPhysicsLoop]);

  const impartPunchImpulse = useCallback(
    (clientX?: number, clientY?: number) => {
      const s = stateRef.current;
      const anchor = anchorRef.current;
      const reduced = prefersReducedMotion();

      let leverFactor = 1.05;
      let sideDir = s.pushParity;

      if (anchor && typeof clientX === "number" && typeof clientY === "number") {
        const rect = anchor.getBoundingClientRect();
        const px = rect.left + pivotXRatio * rect.width;
        const py = rect.top + pivotYRatio * rect.height;
        const relY = Math.max(0.15, (clientY - py) / Math.max(60, rect.height));
        leverFactor = Math.max(0.6, Math.min(1.36, 0.55 + relY * 0.85));
        if (Math.abs(clientX - px) > rect.width * 0.08) {
          sideDir = clientX >= px ? 1 : -1;
        }
      }

      // Boost along current velocity if moving noticeably; otherwise alternate gently
      let impulseDir = sideDir;
      if (Math.abs(s.velocity) > 18) {
        impulseDir = Math.sign(s.velocity);
      } else if (Math.abs(s.angle) > 4) {
        impulseDir = -Math.sign(s.angle);
      }
      s.pushParity = -impulseDir;

      // With omega=2.65 rad/s, +72..90 deg/s swings into ~26-34deg before relaxing back to ~10deg
      const baseKick = reduced ? 62 : 76;
      const maxVel = reduced ? 105 : 145;
      const addedVelocity = impulseDir * baseKick * leverFactor;
      s.velocity = Math.max(-maxVel, Math.min(maxVel, s.velocity + addedVelocity));

      ensurePhysicsLoop();
    },
    [ensurePhysicsLoop, pivotXRatio, pivotYRatio],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const anchor = anchorRef.current;
      const button = rotatorRef.current;
      if (!anchor || !button) return;

      const s = stateRef.current;
      stopPhysicsLoop();

      const rect = anchor.getBoundingClientRect();
      s.pivotX = rect.left + pivotXRatio * rect.width;
      s.pivotY = rect.top + pivotYRatio * rect.height;
      s.anchorHeight = Math.max(80, rect.height);

      s.isDragging = true;
      s.pointerId = e.pointerId;
      s.dragStartX = e.clientX;
      s.dragStartY = e.clientY;
      s.maxTravelPx = 0;
      s.maxDragDeltaDeg = 0;

      const startPtrDeg = pointerAngleFromPivot(e.clientX, e.clientY, s.pivotX, s.pivotY);
      s.dragStartPointerAngle = startPtrDeg;
      s.dragStartSignAngle = s.angle;
      s.lastDragAngle = s.angle;
      s.lastDragTime = performance.now();
      s.trackedDragVelocity = 0;

      try {
        button.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    },
    [pivotXRatio, pivotYRatio, stopPhysicsLoop],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const s = stateRef.current;
      if (!s.isDragging || e.pointerId !== s.pointerId) return;

      const travel = Math.hypot(e.clientX - s.dragStartX, e.clientY - s.dragStartY);
      if (travel > s.maxTravelPx) s.maxTravelPx = travel;

      const curPtrDeg = pointerAngleFromPivot(e.clientX, e.clientY, s.pivotX, s.pivotY);
      let deltaDeg = curPtrDeg - s.dragStartPointerAngle;
      if (deltaDeg > 180) deltaDeg -= 360;
      if (deltaDeg < -180) deltaDeg += 360;

      if (Math.abs(deltaDeg) > s.maxDragDeltaDeg) {
        s.maxDragDeltaDeg = Math.abs(deltaDeg);
      }

      const nextAngle = softClampAngle(s.dragStartSignAngle + deltaDeg, 42);
      const now = performance.now();
      const dt = Math.max(0.004, (now - s.lastDragTime) / 1000);
      const instVel = Math.max(-180, Math.min(180, (nextAngle - s.lastDragAngle) / dt));

      s.trackedDragVelocity = s.trackedDragVelocity * 0.55 + instVel * 0.45;
      s.lastDragAngle = nextAngle;
      s.lastDragTime = now;
      s.angle = nextAngle;

      applyTransform(nextAngle);
    },
    [applyTransform],
  );

  const finishPointerDrag = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
      const s = stateRef.current;
      if (!s.isDragging || e.pointerId !== s.pointerId) return;

      const button = rotatorRef.current;
      if (button) {
        try {
          if (button.hasPointerCapture(e.pointerId)) {
            button.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore if already released
        }
      }

      s.isDragging = false;
      s.pointerId = -1;
      s.lastPointerUpTime = performance.now();

      if (cancelled) {
        s.velocity = 0;
        ensurePhysicsLoop();
        return;
      }

      const isQuickTapOrClick = s.maxTravelPx <= 8 && s.maxDragDeltaDeg < 3.0;
      if (isQuickTapOrClick) {
        impartPunchImpulse(e.clientX, e.clientY);
        return;
      }

      const msSinceMove = performance.now() - s.lastDragTime;
      const momentumDecay = msSinceMove > 95 ? 0 : Math.max(0.2, 1 - msSinceMove / 95);
      const maxVel = prefersReducedMotion() ? 110 : 155;
      s.velocity = Math.max(
        -maxVel,
        Math.min(maxVel, s.trackedDragVelocity * momentumDecay),
      );
      ensurePhysicsLoop();
    },
    [ensurePhysicsLoop, impartPunchImpulse],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => finishPointerDrag(e, false),
    [finishPointerDrag],
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => finishPointerDrag(e, true),
    [finishPointerDrag],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (performance.now() - stateRef.current.lastPointerUpTime < 80 && e.detail !== 0) {
        return;
      }
      impartPunchImpulse(e.clientX || undefined, e.clientY || undefined);
    },
    [impartPunchImpulse],
  );

  return (
    <div ref={anchorRef} data-nsc-anchor={controlId} className={anchorClassName} style={anchorStyle}>
      <button
        ref={rotatorRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClick={handleClick}
        aria-label={ariaLabel}
        data-nsc-control={controlId}
        data-auto-swing={isAutoSwinging ? "true" : "false"}
        className={`block w-full p-0 m-0 border-0 bg-transparent appearance-none cursor-grab active:cursor-grabbing select-none pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7C666]/80 rounded-md ${buttonClassName}`}
        style={{
          transformOrigin: pivotOriginCss,
          touchAction: "none",
          willChange: "transform",
        }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          width={imageWidth}
          height={imageHeight}
          unoptimized
          draggable={false}
          className={`block w-full pointer-events-none select-none ${imageClassName}`}
        />
      </button>
    </div>
  );
}
