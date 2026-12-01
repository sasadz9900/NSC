"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { smoothScrollTo } from "./utils/smoothScroll";
import { setSofaMessy } from "./utils/sofaState";

/**
 * NSC Page 03 — "The Sofa"
 *
 * Fully interactive handcrafted club-room scene:
 * - Desktop (>= md): Full 16:9 uncropped stage composition (1671x941 reference)
 *   with EPAL pallet sofa, seated NSC Girl, two independently draggable pillows
 *   with full 2D throw physics (velocity, gravity, bounce, friction, floor collision),
 *   floral guitar with single-string audio & pressed tilt, hanging lamp toggle with
 *   smooth ambient room illumination, and scrapbook dialogue notes.
 * - Mobile (< md): Dedicated responsive layout with enlarged touch-friendly cushions,
 *   touch throw physics, accessible lamp and guitar targets, and complete mini-game logic.
 */

// Animation Frame Data
const UPSET_FRAME_COUNT = 8;
const UPSET_FRAME_DURATION = 140; // ms
const GIVING_HEART_FRAME_COUNT = 6;
const GIVING_HEART_FRAME_DURATION = 120; // ms

// Physics Constants
const DESKTOP_SNAP_DISTANCE = 110; // Comfortable magnetic return zone
const MOBILE_SNAP_DISTANCE = 65;

const GRAVITY = 0.85; // px/frame^2
const AIR_DRAG = 0.985;
const BOUNCE_RESTITUTION = 0.38; // plush cushion soft bounce
const FLOOR_FRICTION = 0.72; // fabric on woven rug
const ANGULAR_DRAG = 0.94;

// Pre-mounted mascot frame URLs to prevent any frame-swap network flicker or empty-sofa state
const ALL_SOFA_MASCOT_FRAMES: string[] = [
  "/assets/nsc/page03/character/states/nsc_girl_sofa_idle.png",
  "/assets/nsc/page03/character/states/nsc_girl_sofa_upset.png",
  "/assets/nsc/page03/character/states/nsc_girl_sofa_giving_heart.png",
  ...Array.from({ length: UPSET_FRAME_COUNT }, (_, i) => `/assets/nsc/page03/character/animations/upset/frame_${String(i).padStart(3, "0")}.webp`),
  ...Array.from({ length: GIVING_HEART_FRAME_COUNT }, (_, i) => `/assets/nsc/page03/character/animations/giving_heart/frame_${String(i).padStart(3, "0")}.webp`),
];

interface PillowPhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  isDragging: boolean;
  isResting: boolean;
}

export function SofaSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopStageRef = useRef<HTMLDivElement | null>(null);

  // Proportional drag/physics bounds that allow throwing far beyond the sofa into the open scene
  // while keeping the pillow within the overall section and clear of top navigation and right title text
  const getDesktopBounds = useCallback((pillow: "p1" | "p2") => {
    const rect = desktopStageRef.current?.getBoundingClientRect();
    const w = rect?.width || 1440;
    const h = rect?.height || (1440 * 922) / 1706;
    if (pillow === "p1") {
      return {
        minX: -0.155 * w, // Throw far left off the sofa onto the left floor / guitar area (~2.5% left)
        maxX: 0.560 * w,  // Throw across the sofa to the right (~73.9% left)
        minY: -0.250 * h, // Arc high into the open room (~16.4% top)
        floorY: 0.315 * h, // Rest naturally on the room floor / rug in front of or beside the sofa (~72.9% top)
      };
    }
    return {
      minX: -0.480 * w, // Throw far left across the sofa to the left floor (~2.7% left)
      maxX: 0.240 * w,  // Throw far right off the sofa onto the right floor (~74.7% left)
      minY: -0.250 * h, // Arc high into the open room (~16.8% top)
      floorY: 0.320 * h, // Rest naturally on the room floor / rug (~73.9% top)
    };
  }, []);

  const getMobileBounds = useCallback((pillow: "p1" | "p2") => {
    if (pillow === "p1") {
      return {
        minX: -110, // Can fly far left beyond the sofa
        maxX: 190,  // Can fly across the sofa to the right
        minY: -160, // Can fly high into the air
        floorY: 110, // Can land on the floor in front of the sofa
      };
    }
    return {
      minX: -190, // Can fly across the sofa to the left
      maxX: 110,  // Can fly far right beyond the sofa
      minY: -160,
      floorY: 110,
    };
  }, []);

  const clampDesktopOffset = useCallback((pillow: "p1" | "p2", nx: number, ny: number) => {
    const b = getDesktopBounds(pillow);
    return {
      x: Math.max(b.minX, Math.min(b.maxX, nx)),
      y: Math.max(b.minY, Math.min(b.floorY, ny)),
      bounds: b,
    };
  }, [getDesktopBounds]);

  // -------------------------------------------------------------
  // Mini-Game State
  // -------------------------------------------------------------
  // Desktop Pillow Visual State
  const [p1State, setP1State] = useState<{ x: number; y: number; rotation: number; snapping?: boolean }>({ x: 0, y: 0, rotation: 0, snapping: false });
  const [p2State, setP2State] = useState<{ x: number; y: number; rotation: number; snapping?: boolean }>({ x: 0, y: 0, rotation: 0, snapping: false });
  const [isP1Displaced, setIsP1Displaced] = useState(false);
  const [isP2Displaced, setIsP2Displaced] = useState(false);
  const isP1DisplacedRef = useRef(false);
  const isP2DisplacedRef = useRef(false);
  const [activeDragging, setActiveDragging] = useState<"p1" | "p2" | null>(null);

  // Mobile Pillow Visual State
  const [mP1State, setMP1State] = useState<{ x: number; y: number; rotation: number; snapping?: boolean }>({ x: 0, y: 0, rotation: 0, snapping: false });
  const [mP2State, setMP2State] = useState<{ x: number; y: number; rotation: number; snapping?: boolean }>({ x: 0, y: 0, rotation: 0, snapping: false });
  const [mP1Displaced, setMP1Displaced] = useState(false);
  const [mP2Displaced, setMP2Displaced] = useState(false);
  const mP1DisplacedRef = useRef(false);
  const mP2DisplacedRef = useRef(false);
  const [mActiveDragging, setMActiveDragging] = useState<"p1" | "p2" | null>(null);

  // Consolidated messy state
  const isMessy = isP1Displaced || isP2Displaced || mP1Displaced || mP2Displaced;

  // Synchronize messy state with global navigation barrier store
  useEffect(() => {
    setSofaMessy(isMessy);
    return () => {
      setSofaMessy(false);
    };
  }, [isMessy]);

  // Character animation state machine
  const [characterState, setCharacterState] = useState<
    "idle" | "upset_anim" | "upset_hold" | "giving_heart_anim" | "thank_you_hold"
  >("idle");
  const [animFrame, setAnimFrame] = useState(0);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  // Navigation guard warning & drop zone pulse
  const [navWarningActive, setNavWarningActive] = useState(false);
  const [highlightDropZones, setHighlightDropZones] = useState(false);
  const navWarningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // -------------------------------------------------------------
  // Lamp State
  // -------------------------------------------------------------
  const [isLampOn, setIsLampOn] = useState(true);

  // -------------------------------------------------------------
  // Guitar State & Audio
  // -------------------------------------------------------------
  const [isGuitarTilted, setIsGuitarTilted] = useState(false);
  const guitarAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastGuitarPluckRef = useRef<number>(0);

  // -------------------------------------------------------------
  // 2D Physics Refs
  // -------------------------------------------------------------
  const p1PhysicsRef = useRef<PillowPhysicsState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    vRot: 0,
    isDragging: false,
    isResting: true,
  });

  const p2PhysicsRef = useRef<PillowPhysicsState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    vRot: 0,
    isDragging: false,
    isResting: true,
  });

  const mP1PhysicsRef = useRef<PillowPhysicsState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    vRot: 0,
    isDragging: false,
    isResting: true,
  });

  const mP2PhysicsRef = useRef<PillowPhysicsState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    vRot: 0,
    isDragging: false,
    isResting: true,
  });

  // Rolling pointer movement history for accurate throw velocity
  const pointerHistoryRef = useRef<Array<{ x: number; y: number; time: number }>>([]);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initX: number;
    initY: number;
  } | null>(null);

  // Preload audio and animation frames
  useEffect(() => {
    try {
      const audio = new Audio("/assets/nsc/page03/guitar/nsc_guitar_single_string_pluck.mp3");
      audio.preload = "auto";
      guitarAudioRef.current = audio;
    } catch {
      // Audio not supported or blocked
    }

    for (const src of ALL_SOFA_MASCOT_FRAMES) {
      const img = new window.Image();
      img.src = src;
    }
  }, []);

  // -------------------------------------------------------------
  // State Machine Transitions
  // -------------------------------------------------------------
  const updateDisplacement = useCallback(
    (newP1: boolean, newP2: boolean, isMobile: boolean = false) => {
      const willBeMessy = newP1 || newP2;
      const wasMessy = isMobile
        ? (mP1DisplacedRef.current || mP2DisplacedRef.current)
        : (isP1DisplacedRef.current || isP2DisplacedRef.current);

      if (isMobile) {
        mP1DisplacedRef.current = newP1;
        mP2DisplacedRef.current = newP2;
      } else {
        isP1DisplacedRef.current = newP1;
        isP2DisplacedRef.current = newP2;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 1. Scene becomes messy (from clean)
      if (!wasMessy && willBeMessy) {
        if (prefersReducedMotion) {
          setCharacterState("upset_hold");
        } else {
          setCharacterState("upset_anim");
          setAnimFrame(0);
        }
      }

      // 2. Scene restored to clean (from messy)
      if (wasMessy && !willBeMessy) {
        setNavWarningActive(false);
        setHighlightDropZones(false);
        if (navWarningTimerRef.current) clearTimeout(navWarningTimerRef.current);

        if (!rewardClaimed) {
          if (prefersReducedMotion) {
            setCharacterState("thank_you_hold");
            setRewardClaimed(true);
          } else {
            setCharacterState("giving_heart_anim");
            setAnimFrame(0);
          }
        } else {
          setCharacterState("idle");
        }
      }
    },
    [rewardClaimed]
  );

  // Character animation frame sequencer
  useEffect(() => {
    if (characterState !== "upset_anim" && characterState !== "giving_heart_anim") {
      return;
    }

    let rafId: number;
    let startTime: number | null = null;
    const isUpset = characterState === "upset_anim";
    const totalFrames = isUpset ? UPSET_FRAME_COUNT : GIVING_HEART_FRAME_COUNT;
    const frameDuration = isUpset ? UPSET_FRAME_DURATION : GIVING_HEART_FRAME_DURATION;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const currentIdx = Math.floor(elapsed / frameDuration);

      if (currentIdx >= totalFrames) {
        if (isUpset) {
          setCharacterState("upset_hold");
          setAnimFrame(UPSET_FRAME_COUNT - 1);
        } else {
          setCharacterState("thank_you_hold");
          setAnimFrame(GIVING_HEART_FRAME_COUNT - 1);
          setRewardClaimed(true);
        }
      } else {
        setAnimFrame(currentIdx);
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [characterState]);

  // -------------------------------------------------------------
  // 60 FPS 2D Throw Physics Loop (Euler Integration)
  // -------------------------------------------------------------
  useEffect(() => {
    let animId: number;

    const stepPhysics = () => {
      let needsNextFrame = false;

      // 1. Desktop Pillow 1
      const p1 = p1PhysicsRef.current;
      if (!p1.isDragging && !p1.isResting) {
        needsNextFrame = true;
        // Gravity & air drag
        p1.vy += GRAVITY;
        p1.vx *= AIR_DRAG;
        p1.vy *= AIR_DRAG;
        p1.x += p1.vx;
        p1.y += p1.vy;
        p1.rotation += p1.vRot;
        p1.vRot *= ANGULAR_DRAG;

        // Stage-proportional wall & ceiling collisions (prevents overlapping "The Sofa" title or parchment description)
        const b1 = getDesktopBounds("p1");
        if (p1.x < b1.minX) {
          p1.x = b1.minX;
          p1.vx = -p1.vx * 0.45;
        } else if (p1.x > b1.maxX) {
          p1.x = b1.maxX;
          p1.vx = -p1.vx * 0.45;
        }
        if (p1.y < b1.minY) {
          p1.y = b1.minY;
          p1.vy = Math.max(0, -p1.vy * 0.25);
        }

        // Ground / Floor collision
        if (p1.y >= b1.floorY) {
          p1.y = b1.floorY;
          if (Math.abs(p1.vy) > 1.2) {
            p1.vy = -p1.vy * BOUNCE_RESTITUTION;
            p1.vx *= FLOOR_FRICTION;
            p1.vRot *= 0.55;
          } else {
            // Settle on ground
            p1.vy = 0;
            p1.vx *= FLOOR_FRICTION;
            p1.vRot = 0;
            if (Math.abs(p1.vx) < 0.25) {
              p1.vx = 0;
              p1.isResting = true;
              p1.rotation = Math.max(-10, Math.min(10, p1.rotation * 0.7));
            }
          }
        }
        setP1State({ x: p1.x, y: p1.y, rotation: p1.rotation, snapping: false });
      }

      // 2. Desktop Pillow 2
      const p2 = p2PhysicsRef.current;
      if (!p2.isDragging && !p2.isResting) {
        needsNextFrame = true;
        p2.vy += GRAVITY;
        p2.vx *= AIR_DRAG;
        p2.vy *= AIR_DRAG;
        p2.x += p2.vx;
        p2.y += p2.vy;
        p2.rotation += p2.vRot;
        p2.vRot *= ANGULAR_DRAG;

        const b2 = getDesktopBounds("p2");
        if (p2.x < b2.minX) {
          p2.x = b2.minX;
          p2.vx = -p2.vx * 0.45;
        } else if (p2.x > b2.maxX) {
          p2.x = b2.maxX;
          p2.vx = -p2.vx * 0.45;
        }
        if (p2.y < b2.minY) {
          p2.y = b2.minY;
          p2.vy = Math.max(0, -p2.vy * 0.25);
        }

        if (p2.y >= b2.floorY) {
          p2.y = b2.floorY;
          if (Math.abs(p2.vy) > 1.2) {
            p2.vy = -p2.vy * BOUNCE_RESTITUTION;
            p2.vx *= FLOOR_FRICTION;
            p2.vRot *= 0.55;
          } else {
            p2.vy = 0;
            p2.vx *= FLOOR_FRICTION;
            p2.vRot = 0;
            if (Math.abs(p2.vx) < 0.25) {
              p2.vx = 0;
              p2.isResting = true;
              p2.rotation = Math.max(-10, Math.min(10, p2.rotation * 0.7));
            }
          }
        }
        setP2State({ x: p2.x, y: p2.y, rotation: p2.rotation, snapping: false });
      }

      // 3. Mobile Pillow 1
      const mp1 = mP1PhysicsRef.current;
      if (!mp1.isDragging && !mp1.isResting) {
        needsNextFrame = true;
        mp1.vy += GRAVITY * 0.75;
        mp1.vx *= AIR_DRAG;
        mp1.vy *= AIR_DRAG;
        mp1.x += mp1.vx;
        mp1.y += mp1.vy;
        mp1.rotation += mp1.vRot;
        mp1.vRot *= ANGULAR_DRAG;

        const b1 = getMobileBounds("p1");
        if (mp1.x < b1.minX) { mp1.x = b1.minX; mp1.vx = -mp1.vx * 0.4; }
        else if (mp1.x > b1.maxX) { mp1.x = b1.maxX; mp1.vx = -mp1.vx * 0.4; }
        if (mp1.y < b1.minY) { mp1.y = b1.minY; mp1.vy = 0; }

        if (mp1.y >= b1.floorY) {
          mp1.y = b1.floorY;
          if (Math.abs(mp1.vy) > 1.0) {
            mp1.vy = -mp1.vy * BOUNCE_RESTITUTION;
            mp1.vx *= FLOOR_FRICTION;
          } else {
            mp1.vy = 0;
            mp1.vx = 0;
            mp1.vRot = 0;
            mp1.isResting = true;
            mp1.rotation = Math.max(-10, Math.min(10, mp1.rotation * 0.7));
          }
        }
        setMP1State({ x: mp1.x, y: mp1.y, rotation: mp1.rotation, snapping: false });
      }

      // 4. Mobile Pillow 2
      const mp2 = mP2PhysicsRef.current;
      if (!mp2.isDragging && !mp2.isResting) {
        needsNextFrame = true;
        mp2.vy += GRAVITY * 0.75;
        mp2.vx *= AIR_DRAG;
        mp2.vy *= AIR_DRAG;
        mp2.x += mp2.vx;
        mp2.y += mp2.vy;
        mp2.rotation += mp2.vRot;
        mp2.vRot *= ANGULAR_DRAG;

        const b2 = getMobileBounds("p2");
        if (mp2.x < b2.minX) { mp2.x = b2.minX; mp2.vx = -mp2.vx * 0.4; }
        else if (mp2.x > b2.maxX) { mp2.x = b2.maxX; mp2.vx = -mp2.vx * 0.4; }
        if (mp2.y < b2.minY) { mp2.y = b2.minY; mp2.vy = 0; }

        if (mp2.y >= b2.floorY) {
          mp2.y = b2.floorY;
          if (Math.abs(mp2.vy) > 1.0) {
            mp2.vy = -mp2.vy * BOUNCE_RESTITUTION;
            mp2.vx *= FLOOR_FRICTION;
          } else {
            mp2.vy = 0;
            mp2.vx = 0;
            mp2.vRot = 0;
            mp2.isResting = true;
            mp2.rotation = Math.max(-10, Math.min(10, mp2.rotation * 0.7));
          }
        }
        setMP2State({ x: mp2.x, y: mp2.y, rotation: mp2.rotation, snapping: false });
      }

      if (needsNextFrame) {
        animId = requestAnimationFrame(stepPhysics);
      }
    };

    animId = requestAnimationFrame(stepPhysics);
    return () => cancelAnimationFrame(animId);
  }, [activeDragging, mActiveDragging, getDesktopBounds, getMobileBounds]);

  // -------------------------------------------------------------
  // Guitar Pluck Handler
  // -------------------------------------------------------------
  const handleGuitarPluck = useCallback(() => {
    const now = performance.now();
    if (now - lastGuitarPluckRef.current < 200) {
      return;
    }
    lastGuitarPluckRef.current = now;

    setIsGuitarTilted(true);
    setTimeout(() => setIsGuitarTilted(false), 220);

    if (guitarAudioRef.current) {
      try {
        guitarAudioRef.current.currentTime = 0;
        guitarAudioRef.current.play().catch(() => { });
      } catch {
        // Ignore playback rejection
      }
    }
  }, []);

  // -------------------------------------------------------------
  // Lamp Toggle Handler
  // -------------------------------------------------------------
  const handleLampToggle = useCallback(() => {
    setIsLampOn((prev) => !prev);
  }, []);

  // -------------------------------------------------------------
  // Navigation Handlers with Messy Guard
  // -------------------------------------------------------------
  const handlePreviousNavigation = useCallback(() => {
    if (isMessy) {
      setNavWarningActive(true);
      setHighlightDropZones(true);
      if (navWarningTimerRef.current) clearTimeout(navWarningTimerRef.current);
      navWarningTimerRef.current = setTimeout(() => {
        setNavWarningActive(false);
        setHighlightDropZones(false);
      }, 3200);
      return;
    }

    smoothScrollTo("welcome");
  }, [isMessy]);

  const handleNextNavigation = useCallback(() => {
    if (isMessy) {
      setNavWarningActive(true);
      setHighlightDropZones(true);
      if (navWarningTimerRef.current) clearTimeout(navWarningTimerRef.current);
      navWarningTimerRef.current = setTimeout(() => {
        setNavWarningActive(false);
        setHighlightDropZones(false);
      }, 3200);
      return;
    }

    smoothScrollTo("break-time");
  }, [isMessy]);

  // -------------------------------------------------------------
  // Robust Viewport Scroll Lock & Navigation Barrier when Sofa is Messy
  // -------------------------------------------------------------
  useEffect(() => {
    if (!isMessy) return;

    // Pin cleanly to The Sofa section viewport offset
    const sofaEl = document.getElementById("sofa");
    const sofaTop = sofaEl
      ? Math.max(0, window.scrollY + sofaEl.getBoundingClientRect().top)
      : window.scrollY;
    const lockedScrollY = sofaTop;

    const showWarningNotice = () => {
      setNavWarningActive(true);
      setHighlightDropZones(true);
      if (navWarningTimerRef.current) clearTimeout(navWarningTimerRef.current);
      navWarningTimerRef.current = setTimeout(() => {
        setNavWarningActive(false);
        setHighlightDropZones(false);
      }, 3200);
    };

    // Listen to external navigation attempt notices (e.g. TopHeader, TopNavigation, Footer)
    const handleNavWarningEvent = () => {
      showWarningNotice();
      if (Math.abs(window.scrollY - lockedScrollY) > 10) {
        window.scrollTo({ top: lockedScrollY, left: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("nsc:sofa-nav-warning", handleNavWarningEvent);

    // Intercept ANY link click on the page (capture phase) to prevent navigating to any other page or section
    const handleGlobalClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href") || "";
      if (href === "#sofa" || href === "/#sofa") return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      showWarningNotice();
    };
    window.addEventListener("click", handleGlobalClickCapture, { capture: true });

    // 1. Prevent wheel and trackpad scroll
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      showWarningNotice();
    };

    // 2. Prevent mobile touch scrolling unless dragging a pillow
    const handleTouchMove = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      const isPillow = target && target.closest("[data-draggable-pillow]");
      if (!isPillow) {
        if (e.cancelable) {
          e.preventDefault();
        }
        showWarningNotice();
      }
    };

    // 3. Prevent keyboard navigation / scrolling keys
    const SCROLL_KEYS = new Set([
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Space",
      " ",
      "Home",
      "End",
    ]);

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const isEditable =
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.isContentEditable);
      if (isEditable) return;

      // Allow keyboard movement if focusing a pillow directly
      const isPillow = activeEl && activeEl.hasAttribute("data-draggable-pillow");
      if (
        isPillow &&
        (e.key === "ArrowLeft" ||
          e.key === "ArrowRight" ||
          e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "Escape")
      ) {
        return;
      }

      if (SCROLL_KEYS.has(e.key)) {
        e.preventDefault();
        showWarningNotice();
      }
    };

    // 4. Pin scroll position if any programmatic or inertia scroll attempts to leak through
    const handleScroll = () => {
      if (window.scrollY !== lockedScrollY) {
        window.scrollTo({ top: lockedScrollY, left: 0, behavior: "instant" as ScrollBehavior });
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("click", handleGlobalClickCapture, { capture: true });
      window.removeEventListener("nsc:sofa-nav-warning", handleNavWarningEvent);
    };
  }, [isMessy]);

  // -------------------------------------------------------------
  // Desktop Pillow Drag & Throw Physics
  // -------------------------------------------------------------
  const startDesktopDrag = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const pRef = pillow === "p1" ? p1PhysicsRef.current : p2PhysicsRef.current;
    pRef.isDragging = true;
    pRef.isResting = false;
    pRef.vx = 0;
    pRef.vy = 0;
    pRef.vRot = 0;

    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initX: pRef.x,
      initY: pRef.y,
    };

    pointerHistoryRef.current = [{ x: e.clientX, y: e.clientY, time: performance.now() }];

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    setActiveDragging(pillow);
    setHighlightDropZones(true);
  };

  const onDesktopDragMove = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    const now = performance.now();
    pointerHistoryRef.current.push({ x: e.clientX, y: e.clientY, time: now });
    // Keep last 120ms of pointer motion
    pointerHistoryRef.current = pointerHistoryRef.current.filter((p) => now - p.time <= 120);

    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    const clamped = clampDesktopOffset(pillow, dragStartRef.current.initX + dx, dragStartRef.current.initY + dy);
    const newX = clamped.x;
    const newY = clamped.y;

    // Calculate dynamic tilt based on horizontal velocity
    let tilt = 0;
    if (pointerHistoryRef.current.length >= 2) {
      const pFirst = pointerHistoryRef.current[0];
      const pLast = pointerHistoryRef.current[pointerHistoryRef.current.length - 1];
      const dt = Math.max(16, pLast.time - pFirst.time);
      const vx = ((pLast.x - pFirst.x) / dt) * 16.67;
      tilt = Math.max(-14, Math.min(14, vx * 0.9));
    }

    const pRef = pillow === "p1" ? p1PhysicsRef.current : p2PhysicsRef.current;
    pRef.x = newX;
    pRef.y = newY;
    pRef.rotation = tilt;

    if (pillow === "p1") {
      setP1State({ x: newX, y: newY, rotation: tilt, snapping: false });
    } else {
      setP2State({ x: newX, y: newY, rotation: tilt, snapping: false });
    }
  };

  const endDesktopDrag = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const dragDistance = Math.hypot(
      e.clientX - dragStartRef.current.startX,
      e.clientY - dragStartRef.current.startY
    );

    dragStartRef.current = null;
    setActiveDragging(null);
    setHighlightDropZones(false);

    const pRef = pillow === "p1" ? p1PhysicsRef.current : p2PhysicsRef.current;
    pRef.isDragging = false;

    // Check if released within Snap Distance of Home
    const distFromHome = Math.hypot(pRef.x, pRef.y);
    const isCurrentlyDisplaced = pillow === "p1" ? isP1DisplacedRef.current : isP2DisplacedRef.current;

    if (distFromHome <= DESKTOP_SNAP_DISTANCE || (isCurrentlyDisplaced && dragDistance < 6 && pRef.isResting)) {
      // Magnetic Snap to Home
      pRef.x = 0;
      pRef.y = 0;
      pRef.vx = 0;
      pRef.vy = 0;
      pRef.rotation = 0;
      pRef.vRot = 0;
      pRef.isResting = true;

      if (pillow === "p1") {
        setP1State({ x: 0, y: 0, rotation: 0, snapping: true });
        setIsP1Displaced(false);
        updateDisplacement(false, isP2DisplacedRef.current, false);
      } else {
        setP2State({ x: 0, y: 0, rotation: 0, snapping: true });
        setIsP2Displaced(false);
        updateDisplacement(isP1DisplacedRef.current, false, false);
      }
    } else {
      // Apply Throw Physics!
      const now = performance.now();
      const recent = pointerHistoryRef.current.filter((p) => now - p.time <= 100);

      let vx = 0;
      let vy = 0;
      if (recent.length >= 2) {
        const first = recent[0];
        const last = recent[recent.length - 1];
        const dt = Math.max(16, last.time - first.time);
        vx = ((last.x - first.x) / dt) * 16.67;
        vy = ((last.y - first.y) / dt) * 16.67;
      }

      // Clamp max release velocity for responsive organic throw beyond the sofa
      pRef.vx = Math.max(-32, Math.min(32, vx * 1.15));
      pRef.vy = Math.max(-28, Math.min(28, vy * 1.15));
      pRef.vRot = Math.max(-10, Math.min(10, pRef.vx * 0.35));
      pRef.isResting = false;

      if (pillow === "p1") {
        setIsP1Displaced(true);
        updateDisplacement(true, isP2DisplacedRef.current, false);
      } else {
        setIsP2Displaced(true);
        updateDisplacement(isP1DisplacedRef.current, true, false);
      }
    }
  };

  // Keyboard navigation for desktop pillows
  const handlePillowKeyDown = (
    pillow: "p1" | "p2",
    e: React.KeyboardEvent<HTMLDivElement>
  ) => {
    const step = e.shiftKey ? 45 : 18;
    const pRef = pillow === "p1" ? p1PhysicsRef.current : p2PhysicsRef.current;
    let nX = pRef.x;
    let nY = pRef.y;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      nX -= step;
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      nX += step;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nY -= step;
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      nY += step;
    } else if (e.key === "Escape") {
      e.preventDefault();
      pRef.x = 0;
      pRef.y = 0;
      pRef.vx = 0;
      pRef.vy = 0;
      pRef.rotation = 0;
      pRef.vRot = 0;
      pRef.isResting = true;
      if (pillow === "p1") {
        setP1State({ x: 0, y: 0, rotation: 0, snapping: true });
        setIsP1Displaced(false);
        updateDisplacement(false, isP2DisplacedRef.current, false);
      } else {
        setP2State({ x: 0, y: 0, rotation: 0, snapping: true });
        setIsP2Displaced(false);
        updateDisplacement(isP1DisplacedRef.current, false, false);
      }
      return;
    } else {
      return;
    }

    const clampedKey = clampDesktopOffset(pillow, nX, nY);
    nX = clampedKey.x;
    nY = clampedKey.y;

    pRef.x = nX;
    pRef.y = nY;
    pRef.vx = 0;
    pRef.vy = 0;
    pRef.isResting = true;

    const isDisp = Math.hypot(nX, nY) > DESKTOP_SNAP_DISTANCE;
    if (pillow === "p1") {
      setP1State({ x: nX, y: nY, rotation: 0, snapping: false });
      setIsP1Displaced(isDisp);
      updateDisplacement(isDisp, isP2DisplacedRef.current, false);
    } else {
      setP2State({ x: nX, y: nY, rotation: 0, snapping: false });
      setIsP2Displaced(isDisp);
      updateDisplacement(isP1DisplacedRef.current, isDisp, false);
    }
  };

  // -------------------------------------------------------------
  // Mobile Pillow Drag & Throw Physics
  // -------------------------------------------------------------
  const startMobileDrag = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const pRef = pillow === "p1" ? mP1PhysicsRef.current : mP2PhysicsRef.current;
    pRef.isDragging = true;
    pRef.isResting = false;
    pRef.vx = 0;
    pRef.vy = 0;

    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initX: pRef.x,
      initY: pRef.y,
    };

    pointerHistoryRef.current = [{ x: e.clientX, y: e.clientY, time: performance.now() }];

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    setMActiveDragging(pillow);
    setHighlightDropZones(true);
  };

  const onMobileDragMove = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    const now = performance.now();
    pointerHistoryRef.current.push({ x: e.clientX, y: e.clientY, time: now });
    pointerHistoryRef.current = pointerHistoryRef.current.filter((p) => now - p.time <= 100);

    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    const b = getMobileBounds(pillow);
    const newX = Math.max(b.minX, Math.min(b.maxX, dragStartRef.current.initX + dx));
    const newY = Math.max(b.minY, Math.min(b.floorY, dragStartRef.current.initY + dy));

    // Calculate dynamic tilt based on horizontal velocity
    let tilt = 0;
    if (pointerHistoryRef.current.length >= 2) {
      const pFirst = pointerHistoryRef.current[0];
      const pLast = pointerHistoryRef.current[pointerHistoryRef.current.length - 1];
      const dt = Math.max(16, pLast.time - pFirst.time);
      const vx = ((pLast.x - pFirst.x) / dt) * 16.67;
      tilt = Math.max(-14, Math.min(14, vx * 0.9));
    }

    const pRef = pillow === "p1" ? mP1PhysicsRef.current : mP2PhysicsRef.current;
    pRef.x = newX;
    pRef.y = newY;
    pRef.rotation = tilt;

    if (pillow === "p1") {
      setMP1State({ x: newX, y: newY, rotation: tilt, snapping: false });
    } else {
      setMP2State({ x: newX, y: newY, rotation: tilt, snapping: false });
    }
  };

  const endMobileDrag = (
    pillow: "p1" | "p2",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const dragDistance = Math.hypot(
      e.clientX - dragStartRef.current.startX,
      e.clientY - dragStartRef.current.startY
    );

    dragStartRef.current = null;
    setMActiveDragging(null);
    setHighlightDropZones(false);

    const pRef = pillow === "p1" ? mP1PhysicsRef.current : mP2PhysicsRef.current;
    pRef.isDragging = false;

    const distFromHome = Math.hypot(pRef.x, pRef.y);
    const isCurrentlyDisplaced = pillow === "p1" ? mP1DisplacedRef.current : mP2DisplacedRef.current;

    if (distFromHome <= MOBILE_SNAP_DISTANCE || (isCurrentlyDisplaced && dragDistance < 6 && pRef.isResting)) {
      // Snap home
      pRef.x = 0;
      pRef.y = 0;
      pRef.vx = 0;
      pRef.vy = 0;
      pRef.rotation = 0;
      pRef.vRot = 0;
      pRef.isResting = true;

      if (pillow === "p1") {
        setMP1State({ x: 0, y: 0, rotation: 0, snapping: true });
        setMP1Displaced(false);
        updateDisplacement(false, mP2DisplacedRef.current, true);
      } else {
        setMP2State({ x: 0, y: 0, rotation: 0, snapping: true });
        setMP2Displaced(false);
        updateDisplacement(mP1DisplacedRef.current, false, true);
      }
    } else {
      // Mobile Throw
      const now = performance.now();
      const recent = pointerHistoryRef.current.filter((p) => now - p.time <= 100);
      let vx = 0;
      let vy = 0;
      if (recent.length >= 2) {
        const first = recent[0];
        const last = recent[recent.length - 1];
        const dt = Math.max(16, last.time - first.time);
        vx = ((last.x - first.x) / dt) * 16.67;
        vy = ((last.y - first.y) / dt) * 16.67;
      }

      pRef.vx = Math.max(-26, Math.min(26, vx * 1.15));
      pRef.vy = Math.max(-24, Math.min(24, vy * 1.15));
      pRef.vRot = Math.max(-10, Math.min(10, pRef.vx * 0.35));
      pRef.isResting = false;

      if (pillow === "p1") {
        setMP1Displaced(true);
        updateDisplacement(true, mP2DisplacedRef.current, true);
      } else {
        setMP2Displaced(true);
        updateDisplacement(mP1DisplacedRef.current, true, true);
      }
    }
  };

  // Current Character Image Source
  const getCharacterSrc = () => {
    if (characterState === "upset_anim") {
      return `/assets/nsc/page03/character/animations/upset/frame_${String(animFrame).padStart(3, "0")}.webp`;
    }
    if (characterState === "upset_hold") {
      return `/assets/nsc/page03/character/states/nsc_girl_sofa_upset.png`;
    }
    if (characterState === "giving_heart_anim") {
      return `/assets/nsc/page03/character/animations/giving_heart/frame_${String(animFrame).padStart(3, "0")}.webp`;
    }
    if (characterState === "thank_you_hold") {
      return `/assets/nsc/page03/character/states/nsc_girl_sofa_giving_heart.png`;
    }
    return `/assets/nsc/page03/character/states/nsc_girl_sofa_idle.png`;
  };

  return (
    <section
      id="sofa"
      ref={sectionRef}
      aria-label="The Sofa - Natural Sciences Club"
      className="relative w-full overflow-hidden bg-[#0A361D] select-none text-stone-100"
    >
      {/* ========================================================= */}
      {/* DESKTOP LAYOUT (>= md / 768px): Proportional 1671x941 Stage */}
      {/* ========================================================= */}
      <div className="relative hidden md:block w-full overflow-hidden bg-[#09351C]">
        {/* Approved ambient backdrop filling extra widescreen width naturally */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <Image
            src="/assets/nsc/backgrounds/welcome-scene-ambient-backdrop.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center pointer-events-none opacity-85"
          />
        </div>

        {/* 1706x922 Proportional Stage Container (fits cleanly within 1920x1080 desktop height) */}
        <div
          ref={desktopStageRef}
          className="relative z-10 w-full aspect-[1706/922]"
        >
          {/* Layer 1: Seamless Repaired Background Clean Plate (z: 1) */}
          <div className="absolute inset-0 z-[1] pointer-events-none">
            <Image
              src="/assets/nsc/page03/background/the_sofa_background_clean_repaired.png"
              alt="The Sofa - NSC Handcrafted Scrapbook Club Room"
              width={1706}
              height={922}
              sizes="100vw"
              priority
              className="block w-full h-auto pointer-events-none select-none"
            />
          </div>

          {/* ===================================================== */}
          {/* Layer 2: Lamp Lighting & Natural Room Illumination    */}
          {/* ===================================================== */}
          {/* Layer 2A: Lit Bulb Aperture Overlay when Lamp is ON (fades to 0 opacity when OFF, revealing natural unlit bulb) */}
          <div
            className={`pointer-events-none absolute z-[7] transition-opacity duration-[500ms] ease-in-out ${isLampOn ? "opacity-100" : "opacity-0"
              }`}
            style={{
              left: "56.0%",
              top: "19.52%",
              width: "6.15%",
              height: "9.22%",
            }}
          >
            <Image
              src="/assets/nsc/page03/lamp/lamp_on_bulb_lit.png"
              alt=""
              width={105}
              height={85}
              priority
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>

          {/* Layer 2B: Filament Warm Golden Bloom when Lamp is ON */}
          <div
            className={`pointer-events-none absolute z-[6] transition-opacity duration-[500ms] ease-out ${isLampOn ? "opacity-100" : "opacity-0"
              }`}
            style={{
              left: "56.0%",
              top: "19.52%",
              width: "6.15%",
              height: "9.22%",
              background:
                "radial-gradient(circle at 50% 50%, rgba(255, 245, 180, 0.65) 0%, rgba(255, 190, 70, 0.35) 50%, transparent 80%)",
              filter: "blur(3px)",
            }}
          />

          {/* Layer 2C: Warm Ambient Room Illumination when Lamp is ON (Illuminates wall and leaves) */}
          <div
            className={`pointer-events-none absolute inset-0 z-[35] transition-opacity duration-[500ms] ease-out ${isLampOn ? "opacity-100" : "opacity-0"
              }`}
            style={{
              background:
                "radial-gradient(ellipse 50% 60% at 59.1% 23.5%, rgba(255, 215, 120, 0.30) 0%, rgba(255, 175, 75, 0.14) 40%, rgba(255, 140, 50, 0.04) 65%, transparent 82%)",
            }}
          />

          {/* Layer 2D: Soft Ambient Room Dimming when Lamp is OFF (Smooth localized falloff across wall & sofa) */}
          <div
            className={`pointer-events-none absolute inset-0 z-[35] transition-opacity duration-[500ms] ease-in-out ${isLampOn ? "opacity-0" : "opacity-100"
              }`}
            style={{
              background:
                "radial-gradient(ellipse 52% 62% at 59.1% 24%, rgba(5, 12, 7, 0.28) 0%, rgba(5, 12, 7, 0.16) 45%, transparent 80%)",
            }}
          />

          {/* Accessible Lamp Clickable Hotspot (100% transparent hit area, no dark overlays or buttons) */}
          <button
            type="button"
            onClick={handleLampToggle}
            aria-label="Toggle the hanging lamp"
            aria-pressed={isLampOn}
            className="absolute z-[40] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full bg-transparent"
            style={{
              left: "53.5%",
              top: "4%",
              width: "11.5%",
              height: "28%",
            }}
          />

          {/* Layer 3: Interactive Floral Guitar Hotspot (Guitar artwork is part of background plate — no duplicate image) */}
          <div
            className="absolute z-[8] cursor-pointer"
            style={{
              left: "0.24%",
              top: "37.4%",
              width: "12.93%",
              height: "55.37%",
            }}
          >
            <button
              type="button"
              onClick={handleGuitarPluck}
              aria-label="Play one guitar string"
              className="relative w-full h-full block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-lg group bg-transparent cursor-pointer"
            />
          </div>

          {/* ===================================================== */}
          {/* Layer 4: Pallet Sofa Base & Realistic Contact Shadows */}
          {/* ===================================================== */}
          {/* Subtle natural contact shadow under left caster wheel (z: 9) */}
          <div
            className="pointer-events-none absolute z-[9]"
            style={{
              left: "13.8%",
              top: "88.2%",
              width: "3.6%",
              height: "1.4%",
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, 0.22) 0%, transparent 75%)",
              filter: "blur(2px)",
            }}
          />

          {/* Subtle natural contact shadow under right caster wheel (z: 9) */}
          <div
            className="pointer-events-none absolute z-[9]"
            style={{
              left: "65.1%",
              top: "88.2%",
              width: "3.6%",
              height: "1.4%",
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, 0.22) 0%, transparent 75%)",
              filter: "blur(2px)",
            }}
          />

          {/* Pallet Sofa EPAL Base [170, 324, 1020, 525] (z: 10) */}
          <div
            className="pointer-events-none absolute z-[10]"
            style={{
              left: "10.174%",
              top: "34.431%",
              width: "61.041%",
              height: "55.792%",
            }}
          >
            <Image
              src="/assets/nsc/page03/furniture/sofa_epal_base.png"
              alt="Rustic EPAL pallet sofa with floral upholstery"
              width={1020}
              height={525}
              priority
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>

          {/* Pillow 1 Snap Drop Zone Outline (Subtle visual hint when dragging or blocked) */}
          <div
            className={`pointer-events-none absolute z-[12] transition-opacity duration-300 ${highlightDropZones ? "opacity-100" : "opacity-0"
              }`}
            style={{
              left: "17.953%",
              top: "41.445%",
              width: "13.764%",
              height: "22.529%",
              border: "2px dashed rgba(255, 230, 150, 0.75)",
              borderRadius: "14px",
              boxShadow: "0 0 16px rgba(255, 200, 80, 0.4)",
            }}
          />

          {/* Pillow 2 Snap Drop Zone Outline */}
          <div
            className={`pointer-events-none absolute z-[12] transition-opacity duration-300 ${highlightDropZones ? "opacity-100" : "opacity-0"
              }`}
            style={{
              left: "50.688%",
              top: "41.870%",
              width: "12.926%",
              height: "21.041%",
              border: "2px dashed rgba(255, 230, 150, 0.75)",
              borderRadius: "14px",
              boxShadow: "0 0 16px rgba(255, 200, 80, 0.4)",
            }}
          />

          {/* Layer 5: Seated NSC Girl Character [432, 230, 512, 512] (z: 20) */}
          {/* All animation frames pre-mounted at opacity 0/1 to prevent any blank flicker during swaps */}
          <div
            className="absolute z-[20] pointer-events-none select-none flex items-center justify-center"
            style={{
              left: "25.85%",
              top: "24.44%",
              width: "30.64%",
              height: "54.41%",
            }}
          >
            <div
              className="relative w-full h-full"
              style={{
                animation: characterState === "idle" ? "sofaBreathe 3.6s ease-in-out infinite" : "none",
              }}
            >
              {ALL_SOFA_MASCOT_FRAMES.map((frameSrc) => {
                const isActive = getCharacterSrc() === frameSrc;
                return (
                  <img
                    key={frameSrc}
                    src={frameSrc}
                    alt={isActive ? "NSC Girl seated on the pallet sofa" : ""}
                    aria-hidden={!isActive}
                    decoding="sync"
                    className={`absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_12px_22px_rgba(0,0,0,0.55)] ${isActive ? "opacity-100 z-10" : "opacity-0 z-0"
                      }`}
                  />
                );
              })}
            </div>
          </div>

          {/* ===================================================== */}
          {/* Layer 6: Draggable & Throwable Pillows with 2D Physics */}
          {/* ===================================================== */}
          {/* Pillow 1 (Flower Grid) [300, 390, 230, 212] */}
          <div
            role="button"
            tabIndex={0}
            data-draggable-pillow="true"
            aria-label="Flower-grid cushion (draggable and throwable)"
            onPointerDown={(e) => startDesktopDrag("p1", e)}
            onPointerMove={(e) => onDesktopDragMove("p1", e)}
            onPointerUp={(e) => endDesktopDrag("p1", e)}
            onPointerCancel={(e) => endDesktopDrag("p1", e)}
            onKeyDown={(e) => handlePillowKeyDown("p1", e)}
            className="absolute cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
            style={{
              left: "17.953%",
              top: "41.445%",
              width: "13.764%",
              height: "22.529%",
              zIndex: activeDragging === "p1" ? 50 : 30,
              touchAction: "none",
              transform: `translate3d(${p1State.x}px, ${p1State.y}px, 0px) rotate(${p1State.rotation}deg)`,
              transition: p1State.snapping ? "transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)" : "none",
            }}
          >
            <Image
              src="/assets/nsc/page03/pillows/pillow_01_flower_grid.png"
              alt="Handmade flower-grid cushion"
              width={230}
              height={212}
              priority
              className="w-full h-full object-contain pointer-events-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.48)]"
            />
          </div>

          {/* Pillow 2 (Blue Flowers) [847, 394, 216, 198] */}
          <div
            role="button"
            tabIndex={0}
            data-draggable-pillow="true"
            aria-label="Blue-flower cushion (draggable and throwable)"
            onPointerDown={(e) => startDesktopDrag("p2", e)}
            onPointerMove={(e) => onDesktopDragMove("p2", e)}
            onPointerUp={(e) => endDesktopDrag("p2", e)}
            onPointerCancel={(e) => endDesktopDrag("p2", e)}
            onKeyDown={(e) => handlePillowKeyDown("p2", e)}
            className="absolute cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
            style={{
              left: "50.688%",
              top: "41.870%",
              width: "12.926%",
              height: "21.041%",
              zIndex: activeDragging === "p2" ? 50 : 30,
              touchAction: "none",
              transform: `translate3d(${p2State.x}px, ${p2State.y}px, 0px) rotate(${p2State.rotation}deg)`,
              transition: p2State.snapping ? "transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)" : "none",
            }}
          >
            <Image
              src="/assets/nsc/page03/pillows/pillow_02_blue_flowers.png"
              alt="Handmade blue-flower cushion"
              width={216}
              height={198}
              priority
              className="w-full h-full object-contain pointer-events-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.48)]"
            />
          </div>

          {/* Layer 8: Scrapbook Dialogue Paper Note (z: 40) */}
          {(isMessy || characterState === "thank_you_hold" || navWarningActive) && (
            <div
              className="absolute z-[40] pointer-events-none transition-all duration-300 ease-out"
              style={{
                left: "32.5%",
                top: "14.5%",
                maxWidth: "380px",
              }}
            >
              <div
                className={`relative px-4 py-2.5 rounded-sm shadow-xl font-mono text-center select-none ${navWarningActive
                  ? "bg-[#FBE8D3] text-[#7A1F1D] border-2 border-[#D94F3D] rotate-[-1deg]"
                  : characterState === "thank_you_hold"
                    ? "bg-[#FFF9EA] text-[#1E4D2B] border-2 border-[#3C8C56] rotate-[1.5deg]"
                    : "bg-[#FDF3E7] text-[#5C2E1F] border border-[#DEBEA6] rotate-[-1.5deg]"
                  }`}
                style={{
                  boxShadow: "0 8px 20px rgba(0,0,0,0.42), 0 2px 5px rgba(0,0,0,0.25)",
                }}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-10 h-4 bg-[#ECDBC4]/90 border-t border-b border-[#D4C3AB] rotate-[2deg] shadow-xs" />
                <p className="text-sm font-bold tracking-tight">
                  {navWarningActive
                    ? "Wait! Please put the pillows back before you leave!"
                    : characterState === "thank_you_hold"
                      ? "Thank you!"
                      : "Don't mess up our place!"}
                </p>
              </div>
            </div>
          )}

          {/* Layer 9: Scrapbook In-Page Navigation Buttons (z: 45, aligned tightly over stage plate base) */}
          <div className="absolute z-[45] bottom-[1.7%] left-[1.8%] w-[18.4%] min-w-[260px] h-[5.4%] min-h-[38px] flex items-center gap-3">
            <button
              type="button"
              onClick={handlePreviousNavigation}
              aria-label="Go to Welcome page"
              className={`group relative w-[43%] h-full px-3 bg-[#F6ECD9] text-[#3D2619] font-mono text-xs font-bold rounded-sm border border-[#D9C4A6] shadow-md transition-all duration-150 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${isMessy
                ? "bg-[#FBE8D3] hover:text-[#9A2D22] border-[#E8A59E]"
                : "hover:bg-white hover:shadow-lg"
                }`}
              style={{
                boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
              }}
            >
              <span className="text-sm">←</span>
              <span>Welcome</span>
              {isMessy && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleNextNavigation}
              aria-label="Continue exploring NSC website"
              className={`group relative w-[54%] h-full px-3 bg-[#F6ECD9] text-[#3D2619] font-mono text-xs font-bold rounded-sm border border-[#D9C4A6] shadow-md transition-all duration-150 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${isMessy
                ? "bg-[#FBE8D3] hover:text-[#9A2D22] border-[#E8A59E]"
                : "hover:bg-white hover:shadow-lg"
                }`}
              style={{
                boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
              }}
            >
              <span>Explore More</span>
              <span className="text-sm">→</span>
              {isMessy && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE LAYOUT (< md / 768px): Dedicated Scrapbook Layout */}
      {/* ========================================================= */}
      <div
        className="relative md:hidden w-full min-h-[max(100dvh,820px)] flex flex-col justify-between overflow-hidden pt-[74px] pb-6 px-4 transition-[background] duration-[550ms] ease-in-out"
        style={{
          background: isLampOn
            ? "radial-gradient(ellipse at 50% 38%, #144E2C 0%, #0B361D 60%, #062111 100%)"
            : "radial-gradient(ellipse at 50% 38%, #0C2E1A 0%, #082414 60%, #04140B 100%)",
        }}
      >
        {/* Top torn kraft paper border */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-12 overflow-hidden z-10">
          <Image
            src="/assets/nsc/backgrounds/mobile-top-paper.webp"
            alt=""
            width={1280}
            height={62}
            className="w-[280%] max-w-none h-auto -ml-[50%] object-left-top"
          />
        </div>

        {/* Bottom corrugated cardboard border */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-15">
          <Image
            src="/assets/nsc/backgrounds/mobile-bottom-paper.webp"
            alt=""
            width={1280}
            height={79}
            className="w-full h-auto object-cover object-bottom"
          />
        </div>

        {/* Mobile Header: Hanging Lamp & Title */}
        <div className="relative z-20 w-full flex items-start justify-between mt-2 px-1">
          {/* Floral Guitar Hotspot & Visual */}
          <div className="w-20 h-44 relative">
            <button
              type="button"
              onClick={handleGuitarPluck}
              aria-label="Play one guitar string"
              className="w-full h-full block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              style={{
                transformOrigin: "bottom center",
                transform: isGuitarTilted ? "rotate(-2deg) scale(0.98)" : "none",
                transition: "transform 180ms ease-out",
              }}
            >
              <Image
                src="/assets/nsc/page03/guitar/nsc_guitar_floral_cutout.png"
                alt="Floral guitar"
                width={216}
                height={521}
                className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
              />
            </button>
          </div>

          {/* Central Scrapbook Title Card */}
          <div className="flex-1 flex flex-col items-center pt-2 px-2 text-center">
            <div className="bg-[#FAF2E1] text-[#3D2517] px-3.5 py-1.5 rounded-sm border border-[#D5C2A4] shadow-md rotate-[-1deg]">
              <h2 className="text-base font-serif font-bold tracking-tight">The Sofa</h2>
            </div>
            <p className="text-[11px] font-mono text-stone-300 mt-1.5 max-w-[190px]">
              Our favorite spot to chat, share ideas, and unwind.
            </p>
          </div>

          {/* Lamp Toggle Hotspot (Mobile) */}
          <div className="w-18 h-30 relative flex items-center justify-center">
            <button
              type="button"
              onClick={handleLampToggle}
              aria-label="Toggle the hanging lamp"
              aria-pressed={isLampOn}
              className="w-16 h-28 relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-lg group"
            >
              <Image
                src={isLampOn ? "/assets/nsc/page03/lamp/lamp_mobile_fixture_on.png" : "/assets/nsc/page03/lamp/lamp_mobile_fixture_off.png"}
                alt="Hanging copper lamp fixture"
                width={180}
                height={310}
                priority
                className={`w-full h-full object-contain pointer-events-none transition-all duration-[500ms] ${isLampOn
                  ? "brightness-105 drop-shadow-[0_0_20px_rgba(255,200,90,0.7)]"
                  : "brightness-95 opacity-90"
                  }`}
              />
            </button>
          </div>
        </div>

        {/* Mobile Character Speech / Warning Note */}
        {(isMessy || characterState === "thank_you_hold" || navWarningActive) && (
          <div className="relative z-30 w-full flex justify-center px-4 my-2">
            <div
              className={`px-4 py-2 rounded-sm text-xs font-mono font-bold text-center shadow-lg max-w-[320px] ${navWarningActive
                ? "bg-[#FBE8D3] text-[#7A1F1D] border-2 border-[#D94F3D] rotate-[-1deg]"
                : characterState === "thank_you_hold"
                  ? "bg-[#FFF9EA] text-[#1E4D2B] border-2 border-[#3C8C56] rotate-[1deg]"
                  : "bg-[#FDF3E7] text-[#5C2E1F] border border-[#DEBEA6] rotate-[-1deg]"
                }`}
            >
              {navWarningActive
                ? "Wait! Please put the pillows back before you leave!"
                : characterState === "thank_you_hold"
                  ? "Thank you!"
                  : "Don't mess up our place!"}
            </div>
          </div>
        )}

        {/* Mobile Scene: Sofa + Seated Character + Pillows */}
        <div className="relative z-20 w-full max-w-[420px] mx-auto aspect-[1.15] flex items-center justify-center my-auto">
          {/* Subtle Grounding Shadow below Pallet (Mobile) */}
          <div
            className="pointer-events-none absolute z-[8]"
            style={{
              left: "10%",
              right: "10%",
              bottom: "3%",
              height: "12px",
              background:
                "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0, 0, 0, 0.22) 0%, transparent 75%)",
              filter: "blur(3px)",
            }}
          />

          {/* Pallet Sofa Base */}
          <div className="absolute inset-x-2 bottom-4 top-10 pointer-events-none z-[10]">
            <Image
              src="/assets/nsc/page03/furniture/sofa_epal_base.png"
              alt="Sofa base"
              fill
              className="object-contain pointer-events-none"
            />
          </div>

          {/* Pillow 1 Snap Drop Zone Outline (Mobile) */}
          <div
            className={`pointer-events-none absolute z-[12] transition-opacity duration-300 ${highlightDropZones ? "opacity-100" : "opacity-0"
              }`}
            style={{
              left: "14%",
              bottom: "22%",
              width: "28%",
              height: "28%",
              border: "2px dashed rgba(255, 230, 150, 0.75)",
              borderRadius: "12px",
              boxShadow: "0 0 12px rgba(255, 200, 80, 0.4)",
            }}
          />

          {/* Pillow 2 Snap Drop Zone Outline (Mobile) */}
          <div
            className={`pointer-events-none absolute z-[12] transition-opacity duration-300 ${highlightDropZones ? "opacity-100" : "opacity-0"
              }`}
            style={{
              right: "14%",
              bottom: "22%",
              width: "28%",
              height: "28%",
              border: "2px dashed rgba(255, 230, 150, 0.75)",
              borderRadius: "12px",
              boxShadow: "0 0 12px rgba(255, 200, 80, 0.4)",
            }}
          />

          {/* Seated NSC Girl (Pre-mounted frame stack prevents blank-sofa flashes) */}
          <div className="absolute inset-x-12 bottom-8 top-0 pointer-events-none z-[20] flex items-center justify-center">
            <div
              className="relative w-[240px] h-[240px]"
              style={{
                animation: characterState === "idle" ? "sofaBreathe 3.6s ease-in-out infinite" : "none",
              }}
            >
              {ALL_SOFA_MASCOT_FRAMES.map((frameSrc) => {
                const isActive = getCharacterSrc() === frameSrc;
                return (
                  <img
                    key={frameSrc}
                    src={frameSrc}
                    alt={isActive ? "NSC Girl seated on the sofa" : ""}
                    aria-hidden={!isActive}
                    decoding="sync"
                    className={`absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)] ${isActive ? "opacity-100 z-10" : "opacity-0 z-0"
                      }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Draggable & Throwable Pillow 1 (Mobile) */}
          <div
            role="button"
            tabIndex={0}
            data-draggable-pillow="true"
            aria-label="Flower-grid cushion (draggable)"
            onPointerDown={(e) => startMobileDrag("p1", e)}
            onPointerMove={(e) => onMobileDragMove("p1", e)}
            onPointerUp={(e) => endMobileDrag("p1", e)}
            onPointerCancel={(e) => endMobileDrag("p1", e)}
            className="absolute z-[30] cursor-grab active:cursor-grabbing focus:outline-none"
            style={{
              left: "14%",
              bottom: "22%",
              width: "28%",
              height: "28%",
              zIndex: mActiveDragging === "p1" ? 40 : 30,
              touchAction: "none",
              transform: `translate3d(${mP1State.x}px, ${mP1State.y}px, 0px) rotate(${mP1State.rotation}deg)`,
              transition: mP1State.snapping ? "transform 260ms ease-out" : "none",
            }}
          >
            <Image
              src="/assets/nsc/page03/pillows/pillow_01_flower_grid.png"
              alt="Flower cushion"
              fill
              className="object-contain pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
            />
          </div>

          {/* Draggable & Throwable Pillow 2 (Mobile) */}
          <div
            role="button"
            tabIndex={0}
            data-draggable-pillow="true"
            aria-label="Blue-flower cushion (draggable)"
            onPointerDown={(e) => startMobileDrag("p2", e)}
            onPointerMove={(e) => onMobileDragMove("p2", e)}
            onPointerUp={(e) => endMobileDrag("p2", e)}
            onPointerCancel={(e) => endMobileDrag("p2", e)}
            className="absolute z-[30] cursor-grab active:cursor-grabbing focus:outline-none"
            style={{
              right: "14%",
              bottom: "22%",
              width: "28%",
              height: "28%",
              zIndex: mActiveDragging === "p2" ? 40 : 30,
              touchAction: "none",
              transform: `translate3d(${mP2State.x}px, ${mP2State.y}px, 0px) rotate(${mP2State.rotation}deg)`,
              transition: mP2State.snapping ? "transform 260ms ease-out" : "none",
            }}
          >
            <Image
              src="/assets/nsc/page03/pillows/pillow_02_blue_flowers.png"
              alt="Blue flower cushion"
              fill
              className="object-contain pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
            />
          </div>
        </div>

        {/* Mobile Navigation Controls */}
        <div className="relative z-30 w-full flex items-center justify-between px-2 pt-3 pb-2">
          <button
            type="button"
            onClick={handlePreviousNavigation}
            aria-label="Go to Welcome page"
            className={`px-4 py-2 bg-[#F6ECD9] text-[#3D2619] font-mono text-xs font-bold rounded-sm border border-[#D9C4A6] shadow-md flex items-center gap-1.5 active:scale-95 transition-transform ${isMessy ? "opacity-80 border-red-400" : ""
              }`}
          >
            <span>← Welcome</span>
            {isMessy && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          </button>

          <button
            type="button"
            onClick={handleNextNavigation}
            aria-label="Continue exploring NSC website"
            className={`px-4 py-2 bg-[#F6ECD9] text-[#3D2619] font-mono text-xs font-bold rounded-sm border border-[#D9C4A6] shadow-md flex items-center gap-1.5 active:scale-95 transition-transform ${isMessy ? "opacity-80 border-red-400" : ""
              }`}
          >
            <span>Explore More →</span>
            {isMessy && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          </button>
        </div>
      </div>
    </section>
  );
}
