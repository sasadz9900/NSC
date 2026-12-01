"use client";

import React, { useMemo } from "react";
import Image from "next/image";

interface NscMemberCardProps {
  firstName: string;
  lastName: string;
  phone?: string;
  email?: string;
  selectedDepartments: string[];
  memberId?: string;
  isVerified?: boolean;
  joinDate?: string;
  academicYear?: string;
  onPrint?: () => void;
  className?: string;
  compact?: boolean;
}

const DEPT_BADGE_STYLES: Record<string, { bg: string; text: string; icon: string }> = {
  Peda: { bg: "bg-[#7C5BAE]", text: "text-white", icon: "🎓" },
  Event: { bg: "bg-[#E06D3B]", text: "text-white", icon: "📅" },
  Montage: { bg: "bg-[#0284C7]", text: "text-white", icon: "🎬" },
  Design: { bg: "bg-[#D84376]", text: "text-white", icon: "🎨" },
  Sport: { bg: "bg-[#16A34A]", text: "text-white", icon: "🏃" },
  "Relation Intern et Extern": { bg: "bg-[#4F46E5]", text: "text-white", icon: "🤝" },
  "Relation intern et extern": { bg: "bg-[#4F46E5]", text: "text-white", icon: "🤝" },
};

export function NscMemberCard({
  firstName,
  lastName,
  phone,
  email,
  selectedDepartments = [],
  memberId,
  isVerified = false,
  joinDate,
  academicYear = "2026 / 2027",
  onPrint,
  className = "",
  compact = false,
}: NscMemberCardProps) {
  // Generate a deterministic or live unique ID based on input or fallback
  const displayId = useMemo(() => {
    if (memberId) return memberId;
    const nameSeed = `${firstName.trim().toLowerCase()}-${lastName.trim().toLowerCase()}`;
    if (!firstName.trim() && !lastName.trim()) return "NSC-2026-••••";
    let hash = 0;
    for (let i = 0; i < nameSeed.length; i++) {
      hash = (hash << 5) - hash + nameSeed.charCodeAt(i);
      hash |= 0;
    }
    const num = Math.abs(hash) % 9000 + 1000;
    return `NSC-2026-${num}`;
  }, [memberId, firstName, lastName]);

  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const displayDate = joinDate || "November 2026";

  return (
    <div
      id="nsc-member-card-printable"
      className={`relative w-full max-w-[440px] select-none ${className}`}
    >
      {/* Decorative Scrapbook Brass Clip on Top Center */}
      <div
        aria-hidden="true"
        className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 w-14 h-6 flex items-center justify-center pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
      >
        <svg width="44" height="20" viewBox="0 0 44 20" fill="none">
          {/* Wire clip body */}
          <rect x="6" y="2" width="32" height="6" rx="3" fill="#D4AF37" stroke="#997A15" strokeWidth="1" />
          <path d="M12 6V18C12 19 14 19 14 18V6" stroke="#E6C86E" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 6V18C32 19 30 19 30 18V6" stroke="#E6C86E" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22" cy="5" r="1.5" fill="#FFF" opacity="0.6" />
        </svg>
      </div>

      {/* Main Cardstock Body */}
      <div
        className="relative w-full rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-[0_20px_40px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.15)] transition-all duration-300"
        style={{
          background: "linear-gradient(145deg, #FFFDF8 0%, #FAF3E5 50%, #F5ECDB 100%)",
        }}
      >
        {/* Subtle Guilloche / Watermark Pattern Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.035] bg-[radial-gradient(#173F23_1px,transparent_1px)] [background-size:12px_12px]"
        />

        {/* Top Header Bar: Forest Green with Gold Trim */}
        <div
          className="relative px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between border-b-2 border-[#D4AF37] shadow-sm"
          style={{
            background: "linear-gradient(90deg, #092413 0%, #113D21 50%, #0D301A 100%)",
          }}
        >
          {/* Left: NSC Logo + Club Name */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
              <Image
                src="/assets/nsc/nsc-logo.png"
                alt="NSC Logo"
                fill
                className="object-contain"
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-serif font-black text-xs sm:text-sm text-[#F7E7CE] tracking-wider uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  Natural Sciences Club
                </span>
                <span className="text-[10px] text-[#E5C378]">🌿</span>
              </div>
              <span className="text-[8.5px] sm:text-[9.5px] font-medium text-[#C8D9CD] tracking-normal leading-tight">
                Saad Dahlab University — Blida 1
              </span>
            </div>
          </div>

          {/* Right: Official Member Badge Pill */}
          <div className="flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-full bg-[#FAF5EB]/10 border border-[#D4AF37]/60 text-[9px] sm:text-[10px] font-bold text-[#FDF8EE] tracking-tight backdrop-blur-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>OFFICIAL MEMBER</span>
          </div>
        </div>

        {/* Card Body: Photo & Member Credentials */}
        <div className="relative p-3 sm:p-4">
          <div className="flex gap-3 sm:gap-4 items-start">
            {/* Left: Photo / Portrait Box */}
            <div className="shrink-0 flex flex-col items-center">
              <div className="relative w-20 sm:w-24 aspect-[3/3.8] rounded-xl border-2 border-[#C5A059] shadow-inner overflow-hidden bg-gradient-to-b from-[#FAF4EA] to-[#EBE0CD]">
                <Image
                  src="/assets/nsc/be-a-member/mascot/member_card_portrait.png"
                  alt="Member Portrait"
                  fill
                  className="object-cover"
                />

                {/* Verified Gold Holographic Seal Watermark */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-[#FFDF78] via-[#D4AF37] to-[#8C6D1F] border border-white/60 flex items-center justify-center text-[8px] sm:text-[9px] font-black text-[#362506] shadow-sm select-none"
                  title="Official NSC Verification Seal"
                >
                  ✓
                </div>
              </div>

              {/* Status Indicator */}
              <div className="mt-1.5 px-2 py-0.5 rounded-full bg-[#173F23] text-white text-[8px] sm:text-[9px] font-bold tracking-tight">
                {isVerified ? "★ VERIFIED" : "ACTIVE 26/27"}
              </div>
            </div>

            {/* Right: Dynamic Member Information */}
            <div className="flex-1 min-w-0 space-y-2">
              {/* Member Full Name */}
              <div>
                <span className="block text-[8px] sm:text-[9px] font-bold tracking-wider text-[#8B6B43] uppercase">
                  Member Name / Nom du Membre
                </span>
                <p
                  className={`font-serif font-black text-sm sm:text-base md:text-lg leading-tight truncate ${
                    fullName ? "text-[#173F23]" : "text-stone-400 italic"
                  }`}
                >
                  {fullName || "YOUR FULL NAME"}
                </p>
              </div>

              {/* Member ID & Academic Year */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[8px] sm:text-[9px] font-bold tracking-wider text-[#8B6B43] uppercase">
                    Member ID
                  </span>
                  <p className="font-mono font-bold text-xs sm:text-[13px] text-[#85192D] tracking-tight">
                    {displayId}
                  </p>
                </div>
                <div>
                  <span className="block text-[8px] sm:text-[9px] font-bold tracking-wider text-[#8B6B43] uppercase">
                    Academic Year
                  </span>
                  <p className="text-[11px] sm:text-xs font-bold text-stone-800">
                    {academicYear}
                  </p>
                </div>
              </div>

              {/* Selected Departments */}
              <div>
                <span className="block text-[8px] sm:text-[9px] font-bold tracking-wider text-[#8B6B43] uppercase mb-1">
                  Department(s) / Dépt(s)
                </span>
                {selectedDepartments.length > 0 ? (
                  <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto no-scrollbar">
                    {selectedDepartments.map((dept) => {
                      const style = DEPT_BADGE_STYLES[dept] || {
                        bg: "bg-[#173F23]",
                        text: "text-white",
                        icon: "📌",
                      };
                      return (
                        <span
                          key={dept}
                          className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-[9.5px] sm:text-[10.5px] font-bold shadow-xs ${style.bg} ${style.text}`}
                        >
                          <span>{style.icon}</span>
                          <span>{dept}</span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-stone-400 italic">
                    (Select departments on the form)
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Security & Authenticity Bar */}
          <div className="mt-3 pt-2 border-t border-[#DCCBB1] flex items-center justify-between text-stone-600">
            {/* Barcode & Number */}
            <div className="flex flex-col">
              <div className="flex items-center gap-0.5 tracking-tight font-mono text-[14px] sm:text-[16px] leading-none text-stone-800 select-none">
                <span>||||</span>
                <span>|</span>
                <span>|||</span>
                <span>||</span>
                <span>|||||</span>
                <span>||</span>
                <span>||||</span>
                <span>|</span>
                <span>|||</span>
              </div>
              <span className="text-[7.5px] font-mono text-stone-500 tracking-wider">
                NSC-MEMBERSHIP-SYSTEM
              </span>
            </div>

            {/* Club Signature */}
            <div className="flex flex-col items-center">
              <span className="font-handwriting text-sm sm:text-base text-[#123860] leading-none -rotate-2 select-none">
                President Bureau
              </span>
              <span className="text-[7.5px] font-semibold text-stone-500 uppercase tracking-wider">
                Official Signature
              </span>
            </div>

            {/* Gold Hologram Stamp */}
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-[#EFE4D2] border border-[#C5A059]/70 text-[#4A3215]">
              <span className="text-xs">🏛️</span>
              <span className="text-[8px] font-bold tracking-tight">NSC CLUB</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
