"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { PunchingBagSign } from "./PunchingBagSign";
import { WavingGirlCanvas } from "./WavingGirlCanvas";

/**
 * Interactive NSC Welcome Experience.
 * - Desktop (>= md): Full-viewport ambient backdrop with an uncropped 16:9 stage
 *   using welcome-scene-stage-clean.webp, independent hanging heart keyboard,
 *   independent hanging wooden sign, and synchronized waving NSC Girl mascot.
 * - Mobile (< md): Dedicated mobile-first scrapbook composition with identical
 *   pendulum physics around each object's top suspension point and clean waving girl.
 */
export function WelcomeSection() {
  const hasAutoWavedRef = useRef(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isWelcomeInView, setIsWelcomeInView] = useState(false);

  // Detect Welcome section entering/leaving viewport once for automatic wooden sign swing
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsWelcomeInView(entry.isIntersecting && entry.intersectionRatio >= 0.05);
        }
      },
      { threshold: [0, 0.05, 0.2] },
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="welcome"
      ref={sectionRef}
      aria-label="Welcome to Natural Sciences Club"
      className="relative w-full overflow-hidden bg-[#0A361D] select-none"
    >
      {/* Desktop Layout (>= md / 768px): Full-Width Natural 1672x941 Composition + Ambient Backing */}
      <div className="relative hidden md:block w-full overflow-hidden bg-[#09351C]">
        {/* Approved ambient backdrop underneath to fill any wider-than-ratio extra space naturally */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <Image
            src="/assets/nsc/backgrounds/welcome-scene-ambient-backdrop.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center pointer-events-none"
          />
        </div>

        {/* Full-width proportional 1672x941 stage (width: 100%; height: auto) — zero cropping or stretching */}
        <div className="relative z-10 w-full aspect-[1672/941]">
          <Image
            src="/assets/nsc/backgrounds/welcome-scene-stage-clean.webp"
            alt="Natural Sciences Club Welcome chalkboard scene"
            width={1672}
            height={941}
            sizes="100vw"
            className="block w-full h-auto pointer-events-none"
          />

          {/* Independent Heart Keyboard Cutout at exact measured master coordinates [89, 47, 412, 397] */}
          <PunchingBagSign
            controlId="desktop-heart-keyboard"
            ariaLabel="Heart-shaped keyboard hanging decoration"
            isAutoSwinging={isWelcomeInView}
            pivotXRatio={0.3657}
            pivotYRatio={0.0057}
            initialPushParity={-1}
            anchorClassName="absolute z-20"
            anchorStyle={{
              left: "5.323%",
              top: "4.995%",
              width: "19.318%",
              height: "37.194%",
            }}
            buttonClassName="h-full"
            imageSrc="/assets/nsc/objects/heart-keyboard-hanging.webp"
            imageAlt="Heart-shaped keyboard hanging decoration"
            imageWidth={323}
            imageHeight={350}
            imageClassName="h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.45)]"
          />

          {/* Independent Wooden Sign with automatic gentle pendulum + punching-bag drag/push physics */}
          <PunchingBagSign
            controlId="desktop-wooden-sign"
            ariaLabel="Natural Sciences Club hanging wooden sign"
            isAutoSwinging={isWelcomeInView}
            anchorClassName="absolute z-20"
            anchorStyle={{
              left: "72.189%",
              top: "2.763%",
              width: "18.002%",
              height: "37.513%",
            }}
            buttonClassName="h-full"
            imageClassName="h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.42)]"
          />

          {/* Welcome NSC Girl (24fps transparent canvas from approved 61 frames on first scroll & click) */}
          <WavingGirlCanvas
            elementId="desktop-nsc-girl"
            wrapperClassName="absolute z-30 pointer-events-auto"
            wrapperStyle={{
              left: "7.2%",
              bottom: "5.8%",
              width: "23.2%",
            }}
            hasAutoWavedRef={hasAutoWavedRef}
          />
        </div>
      </div>

      {/* Mobile-First Portrait Layout (< md / 768px): Deliberate Scrapbook Composition */}
      <div
        className="relative md:hidden w-full min-h-[max(100dvh,780px)] flex flex-col justify-between overflow-hidden pt-[66px] pb-4 px-3"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, #134C2A 0%, #0B361D 62%, #062111 100%)",
        }}
      >
        {/* Top torn kraft paper border spanning full portrait width (clean 18%..55% paper span without center swirl artifact) */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-14 overflow-hidden z-10">
          <Image
            src="/assets/nsc/backgrounds/mobile-top-paper.webp"
            alt=""
            width={1280}
            height={62}
            className="w-[270%] max-w-none h-auto -ml-[49%] object-left-top"
          />
        </div>

        {/* Top-left foliage cluster from mobile top border scaling proportionally with unclipped pointed leaf tips */}
        <div
          className="pointer-events-none absolute top-0 left-0 w-[35.5%] max-w-[175px] h-14 overflow-hidden z-[11]"
          style={{
            clipPath: "polygon(0 0, 92% 0, 100% 35%, 100% 100%, 0 100%)",
          }}
        >
          <Image
            src="/assets/nsc/backgrounds/mobile-top-paper.webp"
            alt=""
            width={1280}
            height={62}
            className="w-[520%] max-w-none h-auto object-left-top"
          />
        </div>

        {/* Lower-left hibiscus corner cluster trimmed cleanly around petals (no stray kraft-paper rectangle) */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 w-[33%] max-w-[152px] z-10"
          style={{
            clipPath:
              "polygon(0 0, 44% 0, 44% 11%, 100% 11%, 100% 78%, 81% 79%, 75% 88%, 68% 96%, 68% 100%, 0 100%)",
          }}
        >
          <Image
            src="/assets/nsc/backgrounds/mobile-flowers-corner.webp"
            alt=""
            width={225}
            height={376}
            className="w-full h-auto object-contain"
          />
        </div>

        {/* Bottom corrugated cardboard border */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-[15]">
          <Image
            src="/assets/nsc/backgrounds/mobile-bottom-paper.webp"
            alt=""
            width={1280}
            height={79}
            className="w-full h-auto object-cover object-bottom"
          />
        </div>

        {/* Foreground Scrapbook Stack */}
        <div className="relative z-20 w-full max-w-[460px] mx-auto flex flex-col items-center flex-1 justify-between">
          {/* Row 1: NS Club Logo */}
          <div
            className="w-[44%] max-w-[196px] mt-1"
            style={{
              clipPath:
                "polygon(0 0, 84% 0, 84% 12%, 100% 12%, 100% 100%, 0 100%)",
            }}
          >
            <Image
              src="/assets/nsc/brand/welcome-logo-mobile.webp"
              alt="NS Club logo"
              width={350}
              height={158}
              className="w-full h-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
            />
          </div>

          {/* Row 2: Hanging Heart Keyboard & Hanging Wooden Club Sign */}
          <div className="w-full flex items-start justify-between px-1 -mt-3">
            <div className="w-[38%] max-w-[162px] pt-2">
              <PunchingBagSign
                controlId="mobile-heart-keyboard"
                ariaLabel="Heart-shaped keyboard hanging decoration"
                isAutoSwinging={isWelcomeInView}
                pivotXRatio={0.471}
                pivotYRatio={0.1884}
                initialPushParity={-1}
                anchorClassName="w-full"
                imageSrc="/assets/nsc/objects/heart-keyboard-mobile.webp"
                imageAlt="Heart-shaped keyboard decoration"
                imageWidth={325}
                imageHeight={276}
                imageClassName="h-auto object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)]"
              />
            </div>

            <PunchingBagSign
              controlId="mobile-wooden-sign"
              ariaLabel="Natural Sciences Club hanging wooden sign"
              isAutoSwinging={isWelcomeInView}
              anchorClassName="w-[38%] max-w-[160px]"
              imageClassName="h-auto object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)]"
            />
          </div>

          {/* Row 3: Central Welcome to NSC Chalkboard */}
          <div className="w-[87%] max-w-[386px] -mt-2">
            <Image
              src="/assets/nsc/objects/welcome-board-mobile.webp"
              alt="Welcome to NSC chalkboard"
              width={729}
              height={637}
              className="w-full h-auto object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.5)]"
            />
          </div>

          {/* Row 4: Welcome NSC Girl (centered past wave-arm alpha padding to uncover corner flowers) + Blue NSC Plaque */}
          <div className="w-full flex items-end justify-between px-1 pt-1">
            <WavingGirlCanvas
              elementId="mobile-nsc-girl"
              wrapperClassName="relative z-30 w-[58%] max-w-[254px] ml-6 pointer-events-auto"
              hasAutoWavedRef={hasAutoWavedRef}
            />

            <div className="w-[25%] max-w-[106px] mb-2 mr-1">
              <Image
                src="/assets/nsc/objects/nsc-plaque-blue-mobile.webp"
                alt="Vertical blue NSC string-art plaque"
                width={179}
                height={368}
                className="w-full h-auto object-contain rounded-[4px] drop-shadow-[0_10px_16px_rgba(0,0,0,0.5)]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
