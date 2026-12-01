"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { smoothScrollTo } from "./utils/smoothScroll";
import { isSofaMessy, triggerSofaNavWarning } from "./utils/sofaState";

export interface NavItem {
  id: string;
  targetId: string;
  label: string;
  order: number;
  iconSrc: string;
  width: number;
  height: number;
  ariaLabel: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "start-here",
    targetId: "hero",
    label: "Start Here",
    order: 1,
    iconSrc: "/assets/nsc/navigation/icons/01_start-here.png",
    width: 384,
    height: 393,
    ariaLabel: "Go to Section 1: Start Here",
  },
  {
    id: "welcome",
    targetId: "welcome",
    label: "Welcome",
    order: 2,
    iconSrc: "/assets/nsc/navigation/icons/02_welcome.png",
    width: 421,
    height: 374,
    ariaLabel: "Go to Section 2: Welcome",
  },
  {
    id: "sofa",
    targetId: "sofa",
    label: "The Sofa",
    order: 3,
    iconSrc: "/assets/nsc/navigation/icons/03_the-sofa.png",
    width: 400,
    height: 412,
    ariaLabel: "Go to Section 3: The Sofa",
  },
  {
    id: "break-time",
    targetId: "break-time",
    label: "The Break Time",
    order: 4,
    iconSrc: "/assets/nsc/navigation/icons/04_break-time.png",
    width: 436,
    height: 366,
    ariaLabel: "Go to Section 4: The Break Time",
  },
  {
    id: "pink-hope",
    targetId: "pink-hope",
    label: "Pink Hope",
    order: 5,
    iconSrc: "/assets/nsc/navigation/icons/05_pink-hope.png",
    width: 391,
    height: 392,
    ariaLabel: "Go to Section 5: Pink Hope",
  },
  {
    id: "achievements",
    targetId: "our-achievements",
    label: "Our Achievements",
    order: 6,
    iconSrc: "/assets/nsc/navigation/icons/06_our-achievements.png",
    width: 1024,
    height: 682,
    ariaLabel: "Go to Section 6: Our Achievements",
  },
];

const SECTION_MAPPINGS: { navId: string; elementIds: string[] }[] = [
  { navId: "achievements", elementIds: ["our-achievements", "achievements"] },
  { navId: "pink-hope", elementIds: ["pink-hope"] },
  { navId: "break-time", elementIds: ["break-time"] },
  { navId: "sofa", elementIds: ["sofa"] },
  { navId: "welcome", elementIds: ["welcome"] },
  { navId: "start-here", elementIds: ["start-here", "hero"] },
];

export function TopNavigation() {
  const [activeSection, setActiveSection] = useState<string>("start-here");
  const [clickedId, setClickedId] = useState<string | null>(null);
  const [blockedNavId, setBlockedNavId] = useState<string | null>(null);

  const activeSectionRef = useRef<string>("start-here");
  const isProgrammaticScrollRef = useRef(false);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blockedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateActiveSection = useCallback((nextId: string) => {
    if (activeSectionRef.current !== nextId) {
      activeSectionRef.current = nextId;
      setActiveSection(nextId);
    }
  }, []);

  // Synchronize active section based on scroll position & IntersectionObserver (on root page "/")
  useEffect(() => {
    if (typeof window === "undefined") return;

    // On secondary routes like /join or /be-a-member, don't highlight a homepage section as active
    if (window.location.pathname !== "/") {
      updateActiveSection("");
      return;
    }

    // 1. Handle initial hash on mount with smooth scroll animation
    const initialHash = window.location.hash.replace(/^#/, "");
    if (initialHash) {
      const match = SECTION_MAPPINGS.find(
        (m) => m.elementIds.includes(initialHash) || m.navId === initialHash
      );
      if (match) {
        updateActiveSection(match.navId);
        // Align cleanly after hydration layout settles with a smooth scroll animation
        setTimeout(() => {
          isProgrammaticScrollRef.current = true;
          smoothScrollTo(match.elementIds[0], {
            onComplete: () => {
              isProgrammaticScrollRef.current = false;
            },
            onCancel: () => {
              isProgrammaticScrollRef.current = false;
            },
          });
        }, 120);
      }
    }

    // Global programmatic scroll listener to pause observer during any smooth scroll
    const onScrollStart = () => {
      isProgrammaticScrollRef.current = true;
    };
    const onScrollEnd = () => {
      isProgrammaticScrollRef.current = false;
    };
    window.addEventListener("nsc:scroll-start", onScrollStart);
    window.addEventListener("nsc:scroll-end", onScrollEnd);

    // 2. Single IntersectionObserver tracking the currently centered/top-visible section
    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return;

        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length === 0) return;

        const bestEntry = visibleEntries.reduce((best, curr) =>
          curr.intersectionRatio > best.intersectionRatio ? curr : best
        );

        const targetId = bestEntry.target.id;
        const match = SECTION_MAPPINGS.find(
          (m) => m.elementIds.includes(targetId) || m.navId === targetId
        );

        if (match && match.navId !== activeSectionRef.current) {
          updateActiveSection(match.navId);
          window.history.replaceState(null, "", `#${match.navId}`);
        }
      },
      {
        rootMargin: "-100px 0px -45% 0px",
        threshold: [0.15, 0.35, 0.65],
      }
    );

    SECTION_MAPPINGS.forEach((m) => {
      for (const id of m.elementIds) {
        const el = document.getElementById(id);
        if (el) {
          observer.observe(el);
          break;
        }
      }
    });

    // 3. Top/Bottom boundary fallback
    const handleScrollBoundary = () => {
      if (isProgrammaticScrollRef.current) return;

      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      if (scrollY < 100) {
        if (activeSectionRef.current !== "start-here") {
          updateActiveSection("start-here");
          window.history.replaceState(null, "", "#start-here");
        }
        return;
      }

      if (scrollY + windowHeight >= documentHeight - 60) {
        if (activeSectionRef.current !== "achievements") {
          updateActiveSection("achievements");
          window.history.replaceState(null, "", "#achievements");
        }
      }
    };

    window.addEventListener("scroll", handleScrollBoundary, { passive: true });

    // 4. Browser Back/Forward hash changes
    const handlePopState = () => {
      if (isSofaMessy()) {
        window.history.replaceState(null, "", "#sofa");
        triggerSofaNavWarning();
        return;
      }

      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) {
        updateActiveSection("start-here");
        isProgrammaticScrollRef.current = true;
        smoothScrollTo(0, {
          onComplete: () => {
            isProgrammaticScrollRef.current = false;
          },
          onCancel: () => {
            isProgrammaticScrollRef.current = false;
          },
        });
        return;
      }

      const match = SECTION_MAPPINGS.find(
        (m) => m.elementIds.includes(hash) || m.navId === hash
      );

      if (match) {
        updateActiveSection(match.navId);
        isProgrammaticScrollRef.current = true;
        smoothScrollTo(match.elementIds[0], {
          onComplete: () => {
            isProgrammaticScrollRef.current = false;
          },
          onCancel: () => {
            isProgrammaticScrollRef.current = false;
          },
        });
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScrollBoundary);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("nsc:scroll-start", onScrollStart);
      window.removeEventListener("nsc:scroll-end", onScrollEnd);
    };
  }, [updateActiveSection]);

  // Click-to-scroll handler on "/" or route back to "/#id" from "/join"
  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => {
      // If the sofa scene is messy, prevent navigating to any section other than the sofa itself
      if (isSofaMessy() && item.id !== "sofa") {
        e.preventDefault();
        e.stopPropagation();
        setBlockedNavId(item.id);
        if (blockedTimeoutRef.current) clearTimeout(blockedTimeoutRef.current);
        blockedTimeoutRef.current = setTimeout(() => setBlockedNavId(null), 700);
        triggerSofaNavWarning();
        return;
      }

      if (typeof window !== "undefined" && window.location.pathname !== "/") {
        return; // Let Link / anchor navigate to "/#item.id"
      }

      e.preventDefault();

      setClickedId(item.id);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = setTimeout(() => setClickedId(null), 420);

      updateActiveSection(item.id);
      isProgrammaticScrollRef.current = true;

      window.history.pushState(null, "", `#${item.id}`);

      smoothScrollTo(item.targetId || item.id, {
        onComplete: () => {
          isProgrammaticScrollRef.current = false;
        },
        onCancel: () => {
          isProgrammaticScrollRef.current = false;
        },
      });
    },
    [updateActiveSection]
  );

  return (
    <nav
      role="navigation"
      aria-label="Natural Sciences Club Section Navigation"
      className="w-full flex items-center justify-center select-none"
    >
      {/* 
        Center group: 6 enlarged navigation sticker icons in ONE horizontal row
        - Keeps original transparent PNG aspect ratios with object-contain
        - Responsive spacing ensures zero overlap with Logo or Join Us at all widths
      */}
      <div className="flex items-center justify-center py-0.5 px-0.5 sm:px-1 gap-0.5 sm:gap-2 md:gap-2.5 lg:gap-3.5 xl:gap-4.5 flex-nowrap max-w-full overflow-x-auto no-scrollbar touch-pan-x">
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeSection === item.id ||
            (item.id === "start-here" && activeSection === "hero") ||
            (item.id === "achievements" && activeSection === "our-achievements");

          const isClicked = clickedId === item.id;
          const isBlocked = blockedNavId === item.id;

          return (
            <a
              key={item.id}
              href={`/#${item.id}`}
              onClick={(e) => handleNavClick(e, item)}
              aria-label={item.ariaLabel}
              aria-current={isActive ? "page" : undefined}
              className={`group flex-shrink-0 relative flex flex-col items-center justify-center p-0.5 sm:p-1 rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-all duration-300 ease-out ${
                isBlocked
                  ? "scale-95 drop-shadow-[0_0_16px_rgba(239,68,68,0.95)] ring-2 ring-red-500/80 animate-pulse"
                  : isClicked
                  ? "scale-108 -translate-y-1 brightness-110"
                  : isActive
                  ? "scale-105 -translate-y-0.5"
                  : "hover:scale-105 hover:-translate-y-0.5 opacity-95 hover:opacity-100"
              }`}
            >
              <div
                className={`relative transition-all duration-300 ${
                  isClicked
                    ? "filter drop-shadow-[0_0_16px_rgba(255,235,130,0.95)] drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                    : isActive
                      ? "filter drop-shadow-[0_0_14px_rgba(255,235,130,0.85)] drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                      : "filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)] group-hover:drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                }`}
              >
                <Image
                  src={item.iconSrc}
                  alt={`${item.label} sticker`}
                  width={item.width}
                  height={item.height}
                  priority
                  className="h-[36px] min-[430px]:h-[42px] sm:h-[54px] md:h-[64px] lg:h-[78px] xl:h-[86px] w-auto object-contain pointer-events-none select-none transition-transform duration-300"
                />
              </div>

              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)] animate-pulse"
                />
              )}

              <span className="sr-only">
                {item.order}. {item.label} {isActive ? "(Current Section)" : ""}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
