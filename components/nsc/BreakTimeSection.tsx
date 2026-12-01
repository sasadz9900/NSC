"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { smoothScrollTo } from "./utils/smoothScroll";
import { usePrefersReducedMotion } from "./utils/usePrefersReducedMotion";

/**
 * NSC Page 04 — "The Break Time ☕"
 *
 * Handcrafted scrapbook-style university club break corner:
 * - Rich forest-green chalkboard background with wooden counter tabletop,
 *   floating shelf with glass jars, plants, books, stationery, and "The Break Time" banner.
 * - Interactive Hanging Copper Lamp: Click/tap toggles localized bulb glow ON/OFF.
 *   Removes the bulb's internal glow and surrounding warm light while preserving 100%
 *   original brightness for the rest of the scene (no global darkening, no black patches).
 * - Interactive Food & Drink Objects:
 *   1. Coffee cup on the table
 *   2. CLATRONIC coffee machine
 *   3. Brandt microwave
 *   4. Cookie jars on the upper shelf
 *   Clicking/tapping displays a small scrapbook speech bubble with unique, friendly
 *   warnings enforcing Club Rule No. 02 ("NO EATING OR DRINKING INSIDE THE LOCAL").
 * - Strictly Decorative Appliances: No brewing animations, no open microwave doors,
 *   no eating/drinking mascot animations.
 * - Prominent, readable CLUB RULE No. 02 kraft-paper pinned note.
 * - Return navigation to "The Sofa" (#sofa).
 */

interface WarningMessage {
  title: string;
  subtitle: string;
}

interface WarningConfig {
  id: string;
  name: string;
  messages: WarningMessage[];
  desktop: {
    left: string;
    top: string;
    width: string;
    height: string;
    bubble: {
      left: string;
      top: string;
      pointer: "down" | "up";
    };
  };
  mobile: {
    left: string;
    top: string;
    width: string;
    height: string;
  };
}

const WARNING_TARGETS: Record<string, WarningConfig> = {
  cup: {
    id: "cup",
    name: "Coffee cup",
    messages: [
      {
        title: "Hey! Put that coffee down! ☝️",
        subtitle: "No drinking inside the local!",
      },
      {
        title: "Busted! ☕",
        subtitle: "Drinks are strictly prohibited inside the club room!",
      },
      {
        title: "Careful! No sips allowed in here! ♡",
        subtitle: "Please take your drink outside.",
      },
    ],
    desktop: {
      left: "43.5%",
      top: "73.5%",
      width: "8.0%",
      height: "13.0%",
      bubble: {
        left: "44.0%",
        top: "59.5%",
        pointer: "down",
      },
    },
    mobile: {
      left: "41.0%",
      top: "70.0%",
      width: "13.0%",
      height: "22.0%",
    },
  },
  clatronic: {
    id: "clatronic",
    name: "CLATRONIC coffee machine",
    messages: [
      {
        title: "Coffee temptation detected! 😭",
        subtitle: "Remember: no drinks inside the workspace!",
      },
      {
        title: "Hands off the brew! ☕",
        subtitle: "Club Rule No. 02: enjoy coffee outside!",
      },
      {
        title: "Nice try! 😋",
        subtitle: "No coffee brewing or drinking inside the local.",
      },
    ],
    desktop: {
      left: "13.5%",
      top: "43.5%",
      width: "14.0%",
      height: "42.0%",
      bubble: {
        left: "21.5%",
        top: "32.0%",
        pointer: "down",
      },
    },
    mobile: {
      left: "11.0%",
      top: "42.0%",
      width: "17.0%",
      height: "45.0%",
    },
  },
  microwave: {
    id: "microwave",
    name: "Brandt microwave",
    messages: [
      {
        title: "Not in here! 🚫",
        subtitle: "Food must be enjoyed outside the local.",
      },
      {
        title: "No heating snacks inside! 🥪",
        subtitle: "Keep our workspace clean and crumb-free!",
      },
      {
        title: "Step away from the microwave! 🍕",
        subtitle: "Food stays outside per Club Rule No. 02.",
      },
    ],
    desktop: {
      left: "60.0%",
      top: "57.0%",
      width: "24.5%",
      height: "26.0%",
      bubble: {
        left: "56.5%",
        top: "36.5%",
        pointer: "down",
      },
    },
    mobile: {
      left: "58.0%",
      top: "55.0%",
      width: "27.0%",
      height: "30.0%",
    },
  },
  jars: {
    id: "jars",
    name: "Cookie jars on upper shelf",
    messages: [
      {
        title: "Those cookies look tempting! 🍪",
        subtitle: "But remember: no eating inside the local!",
      },
      {
        title: "Caught with your hand near the jar! ✋",
        subtitle: "Sweets and snacks belong outside!",
      },
      {
        title: "No snacking at the club tables! 🧁",
        subtitle: "Respect the workspace rules.",
      },
    ],
    desktop: {
      left: "5.0%",
      top: "5.0%",
      width: "23.0%",
      height: "21.0%",
      bubble: {
        left: "16.5%",
        top: "28.0%",
        pointer: "up",
      },
    },
    mobile: {
      left: "4.0%",
      top: "4.0%",
      width: "25.0%",
      height: "24.0%",
    },
  },
};

interface ActiveWarningState {
  targetKey: string;
  title: string;
  subtitle: string;
  left: string;
  top: string;
  pointer: "down" | "up";
}

export function BreakTimeSection() {
  const sectionRef = useRef<HTMLElement>(null);

  // -------------------------------------------------------------
  // Reduced Motion Detection
  // -------------------------------------------------------------
  const prefersReducedMotion = usePrefersReducedMotion();

  // -------------------------------------------------------------
  // Safe Audio Player
  // -------------------------------------------------------------
  const playSound = useCallback((filename: string, volume = 0.65) => {
    try {
      const audio = new Audio(`/assets/nsc/page04/audio/mp3/${filename}`);
      audio.volume = volume;
      audio.play().catch(() => { });
      return audio;
    } catch {
      return null;
    }
  }, []);

  // -------------------------------------------------------------
  // 1. Hanging Lamp — Lighting Toggle Interaction
  // -------------------------------------------------------------
  const [isLampOn, setIsLampOn] = useState(true);
  const lastActionTimeRef = useRef(0);

  const handleLampToggle = useCallback(() => {
    const now = Date.now();
    if (now - lastActionTimeRef.current < 280) return;
    lastActionTimeRef.current = now;
    setIsLampOn((prev) => !prev);
  }, []);

  // -------------------------------------------------------------
  // 2. Food & Drink Objects Warning Interaction
  // -------------------------------------------------------------
  const [activeWarning, setActiveWarning] = useState<ActiveWarningState | null>(null);
  const messageIndexRef = useRef<Record<string, number>>({});
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTargetClick = useCallback(
    (targetKey: string) => {
      const now = Date.now();
      if (now - lastActionTimeRef.current < 280) return;
      lastActionTimeRef.current = now;

      const config = WARNING_TARGETS[targetKey];
      if (!config) return;

      // Rotate through message variations for this target
      const currentIndex = messageIndexRef.current[targetKey] ?? 0;
      const selectedMessage = config.messages[currentIndex];
      messageIndexRef.current[targetKey] = (currentIndex + 1) % config.messages.length;

      // Update active warning
      setActiveWarning({
        targetKey,
        title: selectedMessage.title,
        subtitle: selectedMessage.subtitle,
        left: config.desktop.bubble.left,
        top: config.desktop.bubble.top,
        pointer: config.desktop.bubble.pointer,
      });

      playSound("workspace_rule_notice.mp3", 0.7);

      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
      }

      // Auto dismiss after ~3.2 seconds
      warningTimerRef.current = setTimeout(() => {
        setActiveWarning(null);
      }, 3200);
    },
    [playSound]
  );

  const handleDismissWarning = useCallback(() => {
    setActiveWarning(null);
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
      }
    };
  }, []);

  // -------------------------------------------------------------
  // Navigation Handler
  // -------------------------------------------------------------
  const handleBackToSofa = useCallback(() => {
    smoothScrollTo("sofa");
  }, []);

  return (
    <section
      id="break-time"
      ref={sectionRef}
      aria-label="The Break Time - Natural Sciences Club"
      className="relative w-full overflow-hidden bg-[#0A1A10] text-white selection:bg-emerald-500/25"
    >
      {/* ========================================================= */}
      {/* DESKTOP LAYOUT (>= md): Full 16:9 Handcrafted Scrapbook   */}
      {/* ========================================================= */}
      <div className="relative hidden md:block w-full overflow-hidden bg-[#0A1A10]">
        {/* Approved ambient backdrop for extra widescreen width */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <Image
            src="/assets/nsc/backgrounds/welcome-scene-ambient-backdrop.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center pointer-events-none opacity-85"
          />
        </div>

        {/* 16:9 Responsive Stage Container (1670x941 reference) */}
        <div className="relative z-10 w-full aspect-[1670/941] select-none overflow-hidden">
          {/* ------------------------------------------------------- */}
          {/* LAYER 1: Master Handcrafted Scene Plate (Lamp ON)       */}
          {/* ------------------------------------------------------- */}
          <div className="absolute inset-0 z-[1] pointer-events-none">
            <Image
              src="/assets/nsc/page04/background/page04_break_time_master_scene.webp"
              alt="The Break Time - Handcrafted Scrapbook Club Room with NSC Girl, Coffee Machine, and Microwave"
              fill
              sizes="(max-width: 1920px) 100vw, 1920px"
              priority
              className="object-cover select-none pointer-events-none"
            />
          </div>

          {/* ------------------------------------------------------- */}
          {/* LAYER 2: Localized Lamp OFF State Overlay               */}
          {/* ------------------------------------------------------- */}
          {/* Smoothly removes bulb internal glow & surrounding warm light without darkening room */}
          <div
            className={`pointer-events-none absolute z-[6] transition-opacity duration-300 ease-in-out ${isLampOn ? "opacity-0" : "opacity-100"
              }`}
            style={{
              left: "38.92%",
              top: "0%",
              width: "23.95%",
              height: "38.26%",
            }}
          >
            <Image
              src="/assets/nsc/page04/lamp/page04_lamp_off_state.webp"
              alt="Lamp switched off"
              fill
              className="object-contain select-none pointer-events-none"
            />
          </div>

          {/* ------------------------------------------------------- */}
          {/* INTERACTIVE HOTSPOTS & CONTROLS                         */}
          {/* ------------------------------------------------------- */}

          {/* 1. Hanging Copper Lamp Click Hotspot */}
          <button
            type="button"
            onClick={handleLampToggle}
            aria-label={isLampOn ? "Turn hanging lamp off" : "Turn hanging lamp on"}
            aria-pressed={isLampOn}
            className="absolute z-30 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full bg-transparent"
            style={{
              left: "44.5%",
              top: "0.5%",
              width: "15.0%",
              height: "27.5%",
            }}
          >
            <span className="sr-only">Toggle hanging copper lamp lighting</span>
          </button>

          {/* 2. Coffee Cup Click Hotspot */}
          <button
            type="button"
            onClick={() => handleTargetClick("cup")}
            aria-label="Coffee cup on the table — Club Rule No. 02"
            className="absolute z-30 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl bg-transparent"
            style={{
              left: WARNING_TARGETS.cup.desktop.left,
              top: WARNING_TARGETS.cup.desktop.top,
              width: WARNING_TARGETS.cup.desktop.width,
              height: WARNING_TARGETS.cup.desktop.height,
            }}
          >
            <span className="sr-only">Click coffee cup to review club rule</span>
          </button>

          {/* 3. CLATRONIC Coffee Machine Click Hotspot */}
          <button
            type="button"
            onClick={() => handleTargetClick("clatronic")}
            aria-label="CLATRONIC coffee maker — Club Rule No. 02"
            className="absolute z-30 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl bg-transparent"
            style={{
              left: WARNING_TARGETS.clatronic.desktop.left,
              top: WARNING_TARGETS.clatronic.desktop.top,
              width: WARNING_TARGETS.clatronic.desktop.width,
              height: WARNING_TARGETS.clatronic.desktop.height,
            }}
          >
            <span className="sr-only">Click coffee machine to review club rule</span>
          </button>

          {/* 4. Brandt Microwave Click Hotspot */}
          <button
            type="button"
            onClick={() => handleTargetClick("microwave")}
            aria-label="Brandt microwave — Club Rule No. 02"
            className="absolute z-30 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl bg-transparent"
            style={{
              left: WARNING_TARGETS.microwave.desktop.left,
              top: WARNING_TARGETS.microwave.desktop.top,
              width: WARNING_TARGETS.microwave.desktop.width,
              height: WARNING_TARGETS.microwave.desktop.height,
            }}
          >
            <span className="sr-only">Click microwave to review club rule</span>
          </button>

          {/* 5. Cookie Jars on Shelf Click Hotspot */}
          <button
            type="button"
            onClick={() => handleTargetClick("jars")}
            aria-label="Cookie jars on upper shelf — Club Rule No. 02"
            className="absolute z-30 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl bg-transparent"
            style={{
              left: WARNING_TARGETS.jars.desktop.left,
              top: WARNING_TARGETS.jars.desktop.top,
              width: WARNING_TARGETS.jars.desktop.width,
              height: WARNING_TARGETS.jars.desktop.height,
            }}
          >
            <span className="sr-only">Click cookie jars to review club rule</span>
          </button>

          {/* ------------------------------------------------------- */}
          {/* SCRAPBOOK SPEECH BUBBLE WARNING                         */}
          {/* ------------------------------------------------------- */}
          {activeWarning && (
            <div
              role="alert"
              aria-live="assertive"
              className={`absolute z-40 pointer-events-auto transition-all duration-300 ${prefersReducedMotion ? "opacity-100" : "animate-in fade-in zoom-in-95 duration-200"
                }`}
              style={{
                left: activeWarning.left,
                top: activeWarning.top,
                transform: "translateX(-50%)",
                width: "min(340px, 23vw)",
              }}
              onClick={handleDismissWarning}
            >
              <div className="relative bg-[#FFFDF5] text-stone-900 px-4 py-3 rounded-2xl border-2 border-[#EADBB8] shadow-[0_12px_28px_rgba(0,0,0,0.55)] cursor-pointer select-none">
                {/* Decorative Red Scrapbook Pushpin */}
                <div
                  className={`absolute left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-600 shadow-[0_2px_5px_rgba(0,0,0,0.4)] border border-red-400 ${activeWarning.pointer === "down" ? "-top-3" : "-bottom-3"
                    }`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-white/70 mx-auto mt-0.5" />
                </div>

                {/* Pointer directed toward the clicked object */}
                {activeWarning.pointer === "down" ? (
                  <div
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0"
                    style={{
                      borderLeft: "10px solid transparent",
                      borderRight: "10px solid transparent",
                      borderTop: "12px solid #FFFDF5",
                    }}
                  />
                ) : (
                  <div
                    className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0"
                    style={{
                      borderLeft: "10px solid transparent",
                      borderRight: "10px solid transparent",
                      borderBottom: "12px solid #FFFDF5",
                    }}
                  />
                )}

                <div className="text-center font-mono space-y-1">
                  <p className="font-bold text-xs md:text-sm text-stone-900 leading-tight">
                    {activeWarning.title}
                  </p>
                  <p className="text-[11px] md:text-xs text-stone-600 italic">
                    {activeWarning.subtitle}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------- */}
          {/* RETURN TO THE SOFA SCRAPBOOK BUTTON                     */}
          {/* ------------------------------------------------------- */}
          <div className="absolute z-30 bottom-5 left-6">
            <button
              type="button"
              onClick={handleBackToSofa}
              aria-label="Return to The Sofa"
              className="group flex items-center gap-2 px-4 py-2 bg-[#F4EBD9] hover:bg-[#EBDDC5] text-stone-900 rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.45)] border border-[#D5C2A5] font-mono text-xs uppercase tracking-wider font-bold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <span className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
              <span>The Sofa</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE LAYOUT (< md / 768px): Dedicated Scrapbook Layout  */}
      {/* ========================================================= */}
      <div className="relative md:hidden w-full min-h-[max(100dvh,800px)] flex flex-col justify-between overflow-hidden pt-[76px] pb-8 px-4 bg-[#0A1A10] select-none">
        {/* Top torn kraft paper border */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-10 overflow-hidden z-10">
          <Image
            src="/assets/nsc/backgrounds/mobile-top-paper.webp"
            alt=""
            width={1280}
            height={62}
            className="w-[280%] max-w-none h-auto -ml-[50%] object-left-top"
          />
        </div>

        {/* Ambient forest-green glow */}
        <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#0F2918] via-[#091D11] to-[#051109]" />

        {/* Content Container */}
        <div className="relative z-10 flex flex-col items-center gap-3 pt-1">
          {/* Mobile Scrapbook Title Header */}
          <div className="relative bg-[#FFFDF5] text-stone-900 px-6 py-2.5 rounded-xl border border-[#D5C2A5] shadow-[0_6px_16px_rgba(0,0,0,0.4)] text-center">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-red-600 shadow border border-red-300" />
            <h2 className="font-serif font-black text-xl text-stone-900 tracking-wide">
              The Break Time ☕
            </h2>
            <p className="text-[11px] font-mono text-stone-600">
              Recharge, reflect, and respect the workspace! ♡
            </p>
          </div>

          {/* Interactive Mobile Scene Card (16:9 window into the handcrafted corner) */}
          <div className="relative w-full max-w-[420px] aspect-[1670/941] rounded-2xl overflow-hidden border-2 border-[#D5C2A5]/60 shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
            {/* Master Scene Background */}
            <Image
              src="/assets/nsc/page04/background/page04_break_time_master_scene.webp"
              alt="The Break Time Handcrafted Room"
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 420px"
            />

            {/* Localized Lamp OFF Overlay on Mobile */}
            <div
              className={`pointer-events-none absolute z-[6] transition-opacity ${prefersReducedMotion ? "duration-0" : "duration-300"
                } ease-in-out ${isLampOn ? "opacity-0" : "opacity-100"
                }`}
              style={{
                left: "38.92%",
                top: "0%",
                width: "23.95%",
                height: "38.26%",
              }}
            >
              <Image
                src="/assets/nsc/page04/lamp/page04_lamp_off_state.webp"
                alt="Lamp switched off"
                fill
                className="object-contain"
              />
            </div>

            {/* Mobile Lamp Tap Hotspot */}
            <button
              type="button"
              onClick={handleLampToggle}
              aria-label={isLampOn ? "Turn lamp off" : "Turn lamp on"}
              className="absolute z-20 cursor-pointer focus:outline-none select-none bg-transparent active:outline-none"
              style={{
                left: "42.0%",
                top: "0.0%",
                width: "20.0%",
                height: "30.0%",
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
            />

            {/* Mobile Coffee Cup Tap Hotspot */}
            <button
              type="button"
              onClick={() => handleTargetClick("cup")}
              aria-label="Tap coffee cup to see rule"
              className="absolute z-20 cursor-pointer focus:outline-none select-none bg-transparent active:outline-none"
              style={{
                left: WARNING_TARGETS.cup.mobile.left,
                top: WARNING_TARGETS.cup.mobile.top,
                width: WARNING_TARGETS.cup.mobile.width,
                height: WARNING_TARGETS.cup.mobile.height,
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
            />

            {/* Mobile Coffee Machine Tap Hotspot */}
            <button
              type="button"
              onClick={() => handleTargetClick("clatronic")}
              aria-label="Tap coffee machine to see rule"
              className="absolute z-20 cursor-pointer focus:outline-none select-none bg-transparent active:outline-none"
              style={{
                left: WARNING_TARGETS.clatronic.mobile.left,
                top: WARNING_TARGETS.clatronic.mobile.top,
                width: WARNING_TARGETS.clatronic.mobile.width,
                height: WARNING_TARGETS.clatronic.mobile.height,
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
            />

            {/* Mobile Microwave Tap Hotspot */}
            <button
              type="button"
              onClick={() => handleTargetClick("microwave")}
              aria-label="Tap microwave to see rule"
              className="absolute z-20 cursor-pointer focus:outline-none select-none bg-transparent active:outline-none"
              style={{
                left: WARNING_TARGETS.microwave.mobile.left,
                top: WARNING_TARGETS.microwave.mobile.top,
                width: WARNING_TARGETS.microwave.mobile.width,
                height: WARNING_TARGETS.microwave.mobile.height,
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
            />

            {/* Mobile Cookie Jars Tap Hotspot */}
            <button
              type="button"
              onClick={() => handleTargetClick("jars")}
              aria-label="Tap cookie jars to see rule"
              className="absolute z-20 cursor-pointer focus:outline-none select-none bg-transparent active:outline-none"
              style={{
                left: WARNING_TARGETS.jars.mobile.left,
                top: WARNING_TARGETS.jars.mobile.top,
                width: WARNING_TARGETS.jars.mobile.width,
                height: WARNING_TARGETS.jars.mobile.height,
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
            />
          </div>

          {/* Quick Tap Helper Label / Active Warning Scrapbook Notification Slot (min-h-[76px] prevents layout shifts) */}
          <div className="relative z-20 w-full max-w-[420px] min-h-[76px] flex items-center justify-center">
            {activeWarning ? (
              <div
                role="alert"
                aria-live="assertive"
                className={`w-full pointer-events-auto cursor-pointer select-none ${prefersReducedMotion ? "opacity-100" : "animate-in fade-in duration-200"
                  }`}
                onClick={handleDismissWarning}
                style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
              >
                <div className="relative bg-[#FFFDF5] text-stone-900 px-4 py-2.5 rounded-xl border-2 border-[#EADBB8] shadow-[0_8px_20px_rgba(0,0,0,0.5)] text-center font-mono">
                  {/* Pointer directed up toward the scene card */}
                  <div
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-0 h-0"
                    style={{
                      borderLeft: "8px solid transparent",
                      borderRight: "8px solid transparent",
                      borderBottom: "10px solid #FFFDF5",
                    }}
                  />
                  <div className="absolute -top-2 left-6 w-3 h-3 rounded-full bg-red-600 shadow border border-red-300" />
                  <p className="font-bold text-xs text-stone-900 leading-tight">
                    {activeWarning.title}
                  </p>
                  <p className="text-[11px] text-stone-600 italic mt-0.5">
                    {activeWarning.subtitle}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-emerald-200/90 tracking-wide py-2">
                <span>Tap food, drinks, or the lamp to explore! ☕</span>
              </div>
            )}
          </div>

          {/* Mobile Dedicated Club Rule No. 02 Card */}
          <div className="relative w-full max-w-[420px] bg-[#FFFDF5] text-stone-900 p-4 rounded-xl border-2 border-[#D5C2A5] shadow-[0_8px_20px_rgba(0,0,0,0.5)] select-none">
            <div className="absolute -top-2 left-6 w-3.5 h-3.5 rounded-full bg-red-600 shadow border border-red-300" />
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full border-2 border-red-500 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-red-500 font-bold text-sm">🚫</span>
              </div>
              <div className="space-y-1">
                <span className="inline-block px-2 py-0.5 bg-emerald-800 text-emerald-100 rounded text-[10px] font-mono font-bold tracking-wider uppercase">
                  Club Rule No. 02
                </span>
                <h3 className="font-bold text-xs text-stone-900 uppercase tracking-wide">
                  NO EATING OR DRINKING INSIDE THE LOCAL
                </h3>
                <p className="text-[11px] text-stone-600 font-mono leading-relaxed">
                  Enjoy your food and drinks outside. Let&apos;s keep our workspace clean! ♡
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Button */}
        <div className="relative z-10 w-full flex justify-center pt-2">
          <button
            type="button"
            onClick={handleBackToSofa}
            aria-label="Return to The Sofa"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#F4EBD9] hover:bg-[#EBDDC5] text-stone-900 rounded-lg shadow-md border border-[#D5C2A5] font-mono text-xs uppercase tracking-wider font-bold active:scale-95 transition-transform"
            style={{
              WebkitTapHighlightColor: "transparent",
              touchAction: "manipulation",
            }}
          >
            <span>←</span>
            <span>The Sofa</span>
          </button>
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
      </div>
    </section>
  );
}
