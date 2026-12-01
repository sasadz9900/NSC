"use client";

import React, { useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, ExternalLink } from "lucide-react";
import { smoothScrollTo } from "./utils/smoothScroll";
import { isSofaMessy, triggerSofaNavWarning } from "./utils/sofaState";

const EXPLORE_LINKS = [
  { id: "start-here", targetId: "hero", label: "Start Here" },
  { id: "welcome", targetId: "welcome", label: "Welcome" },
  { id: "sofa", targetId: "sofa", label: "The Sofa" },
  { id: "break-time", targetId: "break-time", label: "The Break Time" },
  { id: "pink-hope", targetId: "pink-hope", label: "Pink Hope" },
  { id: "achievements", targetId: "our-achievements", label: "Our Achievements" },
];

const MAP_URL =
  "https://www.bing.com/maps/default.aspx?v=2&pc=FACEBK&mid=8100&where1=36.510670955419%2C%202.8812503814697&FORM=FBKPL1&name=Amphi%203%20de%20la%20facult%C3%A9%20des%20sciences%20de%20la%20nature%20et%20de%20la%20vie%20%2C%20Universit%C3%A9%20Saad%20dahlab%2C%20Blida%2C%20Algeria%2C%2009000";

const ADDRESS_TEXT =
  "Amphi 3 de la faculté des sciences de la nature et de la vie, Université Saad Dahlab, Blida, Algeria, 09000.";

export function Footer() {
  const handleExploreClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetId: string, hashId: string) => {
      if (isSofaMessy() && hashId !== "sofa") {
        e.preventDefault();
        e.stopPropagation();
        triggerSofaNavWarning();
        return;
      }

      if (typeof window !== "undefined" && window.location.pathname === "/") {
        e.preventDefault();
        window.history.pushState(null, "", `#${hashId}`);
        smoothScrollTo(targetId === "hero" ? 0 : targetId);
      }
    },
    []
  );

  return (
    <footer
      role="contentinfo"
      aria-label="Natural Sciences Club Footer"
      className="relative w-full z-20 text-[#F5EFE6] overflow-hidden border-t border-amber-200/20"
      style={{
        backgroundColor: "#06180d",
        backgroundImage: `
          radial-gradient(ellipse 85% 75% at 50% 0%, rgba(20, 62, 34, 0.45) 0%, rgba(4, 16, 8, 0.96) 100%),
          url('/assets/nsc/page06/background/achievements_damask_pattern.png')
        `,
        backgroundRepeat: "repeat",
        backgroundSize: "cover, 90px 90px",
      }}
    >
      {/* Delicate Torn Kraft-Gold Paper Accent Strip along top edge */}
      <div
        aria-hidden="true"
        className="w-full h-3 sm:h-4 opacity-80 pointer-events-none"
        style={{
          backgroundImage: "url('/assets/nsc/backgrounds/mobile-bottom-paper.webp')",
          backgroundRepeat: "repeat-x",
          backgroundSize: "auto 100%",
          transform: "scaleY(-1)",
        }}
      />

      {/* Main Three-Column Scrapbook Footer Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-8 text-center md:text-left">
          {/* ── COLUMN 1: About NSC ── */}
          <div className="flex flex-col items-center md:items-start space-y-3.5">
            <div className="inline-flex items-center gap-3 bg-[#F9F4EB] text-stone-900 px-3.5 py-2 rounded-xl border border-[#D8C7A5] shadow-[0_6px_16px_rgba(0,0,0,0.45)] rotate-[-0.8deg]">
              <div className="w-10 h-10 relative shrink-0">
                <Image
                  src="/assets/nsc/nsc-logo.png"
                  alt="Natural Sciences Club Official Logo"
                  width={44}
                  height={44}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left">
                <p className="font-serif font-black text-base text-[#173F23] leading-tight">
                  Natural Sciences Club
                </p>
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#85192D]">
                  Since Blida 1
                </p>
              </div>
            </div>

            <div className="space-y-1 text-xs sm:text-sm text-[#EADFC9]/90 leading-relaxed max-w-xs">
              <p className="font-semibold text-[#F9F4EB]">Natural Sciences Club</p>
              <p>Faculty of Natural and Life Sciences</p>
              <p className="text-amber-200/80">
                University of Saad Dahlab Blida 1, Algeria
              </p>
            </div>
          </div>

          {/* ── COLUMN 2: Explore ── */}
          <div className="flex flex-col items-center md:items-start">
            <div className="inline-block px-3.5 py-1 mb-4 rounded-sm bg-[#F4EBD9] text-[#85192D] font-serif font-black text-base tracking-wide border border-[#D8C7A5] shadow-md rotate-[0.8deg]">
              Explore
            </div>

            <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-6 gap-y-2.5 text-xs sm:text-sm">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/#${item.id}`}
                    onClick={(e) => handleExploreClick(e, item.targetId, item.id)}
                    className="group inline-flex items-center gap-2 text-[#F5EFE6]/85 hover:text-amber-300 transition-colors duration-200 font-medium py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400/60 group-hover:bg-amber-300 group-hover:scale-125 transition-all" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── COLUMN 3: Stay Connected & Find Us ── */}
          <div className="flex flex-col items-center md:items-start md:col-span-2 lg:col-span-1 space-y-5">
            {/* Stay Connected */}
            <div className="w-full flex flex-col items-center md:items-start">
              <div className="inline-block px-3.5 py-1 mb-3.5 rounded-sm bg-[#F4EBD9] text-[#173F23] font-serif font-black text-base tracking-wide border border-[#D8C7A5] shadow-md rotate-[-0.8deg]">
                Stay Connected
              </div>

              {/* Paper-Sticker Social Media Buttons */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mb-3.5">
                {/* Facebook */}
                <a
                  href="https://www.facebook.com/naturalsciencesclub"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Natural Sciences Club on Facebook (opens in new tab)"
                  className="group inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F4EB] hover:bg-white text-stone-900 border border-[#D8C7A5] shadow-[0_4px_10px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(212,175,55,0.3)] transition-all duration-200 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <svg
                    className="w-4 h-4 text-[#1877F2] shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  <span>Facebook</span>
                </a>

                {/* Instagram */}
                <a
                  href="https://www.instagram.com/natural_sciences_club/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Natural Sciences Club on Instagram (opens in new tab)"
                  className="group inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F4EB] hover:bg-white text-stone-900 border border-[#D8C7A5] shadow-[0_4px_10px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(212,175,55,0.3)] transition-all duration-200 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <svg
                    className="w-4 h-4 text-[#E4405F] shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                  <span>Instagram</span>
                </a>

                {/* TikTok */}
                <a
                  href="https://www.tiktok.com/@natural_sicences_club"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Natural Sciences Club on TikTok (opens in new tab)"
                  className="group inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F4EB] hover:bg-white text-stone-900 border border-[#D8C7A5] shadow-[0_4px_10px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(212,175,55,0.3)] transition-all duration-200 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <svg
                    className="w-4 h-4 text-stone-900 shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.16z" />
                  </svg>
                  <span>TikTok</span>
                </a>
              </div>

              {/* Official Email */}
              <div className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm">
                <span className="text-amber-300 font-semibold">Email Us:</span>
                <a
                  href="mailto:blidansclub@gmail.com"
                  aria-label="Send email to blidansclub@gmail.com"
                  className="inline-flex items-center gap-1.5 text-[#F9F4EB] hover:text-amber-300 underline decoration-amber-300/40 underline-offset-4 transition-colors font-mono"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>blidansclub@gmail.com</span>
                </a>
              </div>
            </div>

            {/* Find Us — Location & Address */}
            <div className="w-full pt-3 border-t border-emerald-900/60 flex flex-col items-center md:items-start space-y-2">
              <h3 className="font-serif font-bold text-sm uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Find Us</span>
              </h3>

              <p className="text-xs text-[#EADFC9]/85 leading-relaxed max-w-sm">
                {ADDRESS_TEXT}
              </p>

              <a
                href={MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View Natural Sciences Club location on Bing Maps (opens in new tab)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#85192D] hover:bg-[#9F2139] text-amber-50 text-xs font-bold border border-amber-300/30 shadow-md hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>View on Map</span>
                <ExternalLink className="w-3 h-3 opacity-80" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Ribbon */}
        <div className="mt-8 pt-5 border-t border-emerald-900/50 text-center text-[11px] font-mono text-stone-400">
          Natural Sciences Club (NSC) • University of Saad Dahlab Blida 1, Algeria • A Journey Inside NSC
        </div>
      </div>
    </footer>
  );
}
