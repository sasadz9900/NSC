"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import { TopHeader } from "./TopHeader";
import { Footer } from "./Footer";
import { NscMemberCard } from "./NscMemberCard";

interface DepartmentOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  lightBg: string;
  borderColor: string;
}

const DEPARTMENTS: DepartmentOption[] = [
  {
    id: "Peda",
    name: "Peda",
    icon: "🎓",
    color: "#7C5BAE",
    lightBg: "#F4EFFB",
    borderColor: "#D6C7EE",
  },
  {
    id: "Event",
    name: "Event",
    icon: "📅",
    color: "#E06D3B",
    lightBg: "#FDF2EC",
    borderColor: "#F4C4AE",
  },
  {
    id: "Montage",
    name: "Montage",
    icon: "🎬",
    color: "#0284C7",
    lightBg: "#EDF7FD",
    borderColor: "#B8E2F8",
  },
  {
    id: "Design",
    name: "Design",
    icon: "🎨",
    color: "#D84376",
    lightBg: "#FDF0F4",
    borderColor: "#F5BFD2",
  },
  {
    id: "Sport",
    name: "Sport",
    icon: "🏃",
    color: "#16A34A",
    lightBg: "#EEFBF2",
    borderColor: "#BCEBC9",
  },
  {
    id: "Relation Intern et Extern",
    name: "Relation Intern et extern",
    icon: "🤝",
    color: "#4F46E5",
    lightBg: "#EFF0FE",
    borderColor: "#C5C8FA",
  },
];

export function BeAMemberPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{ id: string; name: string; depts: string[] } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Multi-select department toggle — preserves exact existing logic
  const toggleDepartment = useCallback((deptId: string) => {
    setSelectedDepartments((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId]
    );
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.departments;
      return copy;
    });
  }, []);

  // Preserved form submit handler & Google Sheets integration via /api/membership
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const errors: Record<string, string> = {};

    if (!firstName.trim() || firstName.trim().length < 2) {
      errors.firstName = "First name is required (min 2 characters).";
    }

    if (!lastName.trim() || lastName.trim().length < 2) {
      errors.lastName = "Last name is required (min 2 characters).";
    }

    const cleanPhone = phone.replace(/[\s\-\.\(\)]/g, "");
    if (!cleanPhone || cleanPhone.length < 9) {
      errors.phone = "Please enter a valid phone number (e.g. 0550 12 34 56).";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim().toLowerCase())) {
      errors.email = "Please enter a valid email address.";
    }

    if (selectedDepartments.length === 0) {
      errors.departments = "Please select at least one department.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage("Please fill in all required fields marked with an asterisk (*).");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          departments: selectedDepartments,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to submit membership application.");
      }

      setIsSuccess(true);
      setSuccessData({
        id: result.data?.id || "NSC-MEMBER",
        name: `${firstName.trim()} ${lastName.trim()}`,
        depts: selectedDepartments,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setPhone("");
    setEmail("");
    setSelectedDepartments([]);
    setIsSuccess(false);
    setErrorMessage(null);
    setSuccessData(null);
    setFieldErrors({});
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#061A0C] text-stone-900 selection:bg-amber-700/25 selection:text-stone-900 overflow-x-hidden font-sans">
      {/* 1. Preserved Floating Top Navigation */}
      <TopHeader />

      {/* 
        2. Master Scrapbook Scene Layering:
        - 4K high-resolution seamless scrapbook background containing:
          - Deep forest-green damask texture
          - Vintage hanging bronze lamp with amber cone of light (top-right)
          - Natural leafy botanical vines framing top and sides
          - Clean torn parchment borders (top and bottom) with pink washi tape
      */}
      <div
        className="relative flex-1 w-full flex flex-col justify-between"
        style={{
          backgroundColor: "#061A0C",
          backgroundImage: "url('/assets/nsc/be-a-member/background/forest_scrapbook_background_4k.webp')",
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover",
          backgroundPosition: "center top",
        }}
      >
        {/* 3. Main Content Container in Normal Document Flow */}
        <main className="relative z-10 w-full max-w-[1240px] mx-auto px-4 sm:px-6 md:px-8 pt-24 sm:pt-26 lg:pt-28 pb-10 sm:pb-14">
          {/* A. Master "Be a Member" Heading Sticker & Connected Subtitle Banner */}
          <div className="flex flex-col items-center justify-center text-center mb-7 sm:mb-9 select-none">
            {/* 1. "Be a Member" Arch Sticker */}
            <div className="relative w-full max-w-[620px] sm:max-w-[700px] md:max-w-[760px] aspect-[2776/880] flex flex-col items-center justify-center">
              {/* Torn Parchment Banner Asset */}
              <Image
                src="/assets/nsc/be-a-member/panels/be_a_member_title_banner.png"
                alt=""
                fill
                priority
                className="object-contain drop-shadow-[0_16px_36px_rgba(0,0,0,0.65)] pointer-events-none"
              />

              {/* Decorative Washi Tape Accent on Top-Left Corner */}
              <div
                aria-hidden="true"
                className="absolute -top-3 sm:-top-4 left-6 sm:left-12 w-20 sm:w-28 h-7 sm:h-9 z-20 pointer-events-none -rotate-6 opacity-95"
              >
                <Image
                  src="/assets/nsc/be-a-member/panels/pink_washi_tape.png"
                  alt=""
                  width={922}
                  height={358}
                  className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
                />
              </div>

              {/* Heading Content */}
              <div className="relative z-10 flex flex-col items-center justify-center px-4 sm:px-8 pt-3 sm:pt-4">
                {/* Vintage Golden Radiant Sunburst Rays & Sparkles */}
                <div className="flex items-center justify-center gap-2 sm:gap-3 mb-1" aria-hidden="true">
                  <span className="text-[#F5B82E] text-xs sm:text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">✦</span>
                  <div className="w-12 sm:w-14 h-5 sm:h-6 flex items-center justify-center">
                    <svg width="100%" height="100%" viewBox="0 0 52 24" fill="none">
                      <path d="M6 22C10 15 15 9 20 4" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                      <path d="M26 23V2" stroke="#F5B82E" strokeWidth="3.5" strokeLinecap="round" />
                      <path d="M46 22C42 15 37 9 32 4" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="26" cy="2" r="2.5" fill="#E07A2B" />
                    </svg>
                  </div>
                  <span className="text-[#F5B82E] text-xs sm:text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">✦</span>
                </div>

                {/* Main Heading flanked by Handcrafted Botanical Laurels & Wax Seal Emblem */}
                <div className="relative flex items-center justify-center gap-1.5 sm:gap-3">
                  {/* Left Botanical Laurel Flourish */}
                  <div className="w-7 sm:w-9 md:w-10 h-11 sm:h-14 md:h-16 flex items-center justify-center opacity-95 select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]" aria-hidden="true">
                    <svg width="100%" height="100%" viewBox="0 0 36 60" fill="none">
                      <path d="M28 56C26 42 20 24 6 8" stroke="#4A2A14" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M25 46C20 45 15 47 16 51C17 55 23 53 25 46Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M27 38C32 37 36 41 33 45C30 48 26 43 27 38Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M21 32C16 30 11 33 13 38C15 42 20 39 21 32Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M22 23C27 21 32 24 30 29C27 33 22 29 22 23Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M15 16C10 14 6 18 9 22C12 25 16 22 15 16Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M14 8C18 5 23 7 22 12C20 16 15 14 14 8Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M6 8C5 3 9 1 12 3C14 5 11 9 6 8Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                    </svg>
                  </div>

                  {/* Heading Text */}
                  <h1 className="font-serif italic font-black text-3xl sm:text-5xl md:text-6xl text-[#5A0F1D] tracking-tight drop-shadow-[0_2px_0_rgba(255,248,235,0.95)] drop-shadow-[0_4px_10px_rgba(40,5,12,0.4)]">
                    Be a Member
                  </h1>

                  {/* Crafted Membership Wax Seal Badge Emblem */}
                  <div
                    aria-hidden="true"
                    className="relative w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-[#E58032] via-[#C85D19] to-[#993E08] border-2 border-[#FAF5EC] flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.35)] select-none -mt-4 sm:-mt-6 ring-2 ring-amber-300/60"
                    title="NSC Member Badge"
                  >
                    <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white drop-shadow">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <line x1="19" y1="8" x2="19" y2="14" />
                      <line x1="22" y1="11" x2="16" y2="11" />
                    </svg>
                  </div>

                  {/* Right Botanical Laurel Flourish */}
                  <div className="w-7 sm:w-9 md:w-10 h-11 sm:h-14 md:h-16 flex items-center justify-center opacity-95 select-none scale-x-[-1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]" aria-hidden="true">
                    <svg width="100%" height="100%" viewBox="0 0 36 60" fill="none">
                      <path d="M28 56C26 42 20 24 6 8" stroke="#4A2A14" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M25 46C20 45 15 47 16 51C17 55 23 53 25 46Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M27 38C32 37 36 41 33 45C30 48 26 43 27 38Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M21 32C16 30 11 33 13 38C15 42 20 39 21 32Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M22 23C27 21 32 24 30 29C27 33 22 29 22 23Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M15 16C10 14 6 18 9 22C12 25 16 22 15 16Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M14 8C18 5 23 7 22 12C20 16 15 14 14 8Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                      <path d="M6 8C5 3 9 1 12 3C14 5 11 9 6 8Z" fill="#5C3B1E" stroke="#3D200E" strokeWidth="0.8" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Redesigned Information / Subtitle Sticker (Directly Underneath, Visually Connected & Uncrowded) */}
            <div className="relative mt-2 sm:mt-3 max-w-[580px] sm:max-w-[660px] md:max-w-[700px] w-full px-2 sm:px-4">
              <div className="relative flex items-center justify-center px-4 sm:px-6 md:px-8 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#FAF5EB]/95 border-2 border-[#D8C7AA] shadow-[0_6px_18px_rgba(0,0,0,0.35),0_1px_3px_rgba(0,0,0,0.15)] ring-1 ring-[#FAF5EB]/60">
                {/* Left Mini Star Accent */}
                <span className="hidden sm:inline-block text-[#C89B3C] text-xs md:text-sm mr-2.5 select-none" aria-hidden="true">
                  ✦
                </span>

                <p className="text-xs sm:text-sm md:text-[14.5px] font-semibold text-[#2A1D15] tracking-normal leading-snug sm:leading-relaxed text-center">
                  Join NSC and be part of a scientific community that creates, organizes, and makes an impact.
                </p>

                {/* Right Mini Star Accent */}
                <span className="hidden sm:inline-block text-[#C89B3C] text-xs md:text-sm ml-2.5 select-none" aria-hidden="true">
                  ✦
                </span>
              </div>
            </div>
          </div>

          {/* 
            B. Balanced Two-Column Composition:
            - Left Column: Authentic Torn Parchment Membership Form Card
            - Right Column: Live Interactive NSC Member Card + Mascot
          */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-start justify-center">
            {/* LEFT COLUMN: Parchment Form Card */}
            <div className="lg:col-span-7 w-full flex justify-center lg:justify-end">
              <div
                id="membership-form"
                className="relative w-full max-w-[580px] transition-all"
              >
                {/* 1. Authentic Torn Parchment Panel Asset with Real Torn Edges & Clip */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-x-3 sm:-inset-x-5 -inset-y-5 sm:-inset-y-7 pointer-events-none z-0 filter drop-shadow-[0_22px_45px_rgba(0,0,0,0.65)]"
                >
                  <Image
                    src="/assets/nsc/be-a-member/panels/membership_form_parchment_panel.png"
                    alt=""
                    fill
                    className="object-fill"
                    priority
                  />
                </div>

                {/* 2. Decorative Washi Tape on Top-Left Corner of Parchment */}
                <div
                  aria-hidden="true"
                  className="absolute -top-5 sm:-top-7 -left-3 sm:-left-4 w-20 sm:w-28 h-7 sm:h-9 z-20 pointer-events-none -rotate-12 opacity-95 filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]"
                >
                  <Image
                    src="/assets/nsc/be-a-member/panels/pink_washi_tape.png"
                    alt=""
                    width={922}
                    height={358}
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* 3. Decorative Silver Wire Paperclip on Top-Right Corner */}
                <div
                  aria-hidden="true"
                  className="absolute -top-3 sm:-top-5 right-6 sm:right-10 z-20 pointer-events-none filter drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                >
                  <svg width="34" height="64" viewBox="0 0 34 64" fill="none">
                    {/* Shadow layer */}
                    <path
                      d="M11 52V15C11 8.5 17 4 23 4C29 4 31 8.5 31 15V48C31 55 24 60 17 60C10 60 3 55 3 48V19"
                      stroke="rgba(0,0,0,0.25)"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    {/* Metal wire body */}
                    <path
                      d="M10 50V14C10 8 16 3 22 3C28 3 30 8 30 14V46C30 53 23 58 16 58C9 58 2 53 2 46V18"
                      stroke="#E3E8EE"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {/* Inner highlight */}
                    <path
                      d="M10 50V14C10 8 16 3 22 3C28 3 30 8 30 14V46C30 53 23 58 16 58C9 58 2 53 2 46V18"
                      stroke="#8E99A8"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* 4. Form Content container cleanly padded within parchment */}
                <div className="relative z-10 px-6 sm:px-10 md:px-12 pt-11 sm:pt-13 pb-8 sm:pb-10">
                  {/* Form Header matching Visual Reference: 📋 + 🌿 NSC 🌿 + Membership Form + Pill */}
                  <div className="flex flex-col items-center text-center pb-3 mb-3 select-none">
                    {/* Row with Clipboard Icon and Titles */}
                    <div className="flex items-center justify-center gap-3 sm:gap-4">
                      {/* Wooden Clipboard Icon */}
                      <div className="w-10 sm:w-12 h-12 sm:h-14 shrink-0 relative filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]" aria-hidden="true">
                        <svg width="100%" height="100%" viewBox="0 0 48 56" fill="none">
                          {/* Board body */}
                          <rect x="4" y="6" width="40" height="48" rx="6" fill="#8C532A" stroke="#5C3314" strokeWidth="2" />
                          <rect x="8" y="12" width="32" height="38" rx="3" fill="#FFF9ED" stroke="#D8C7AA" strokeWidth="1" />
                          {/* Lines & Checkmarks */}
                          <path d="M12 20H16M20 20H36" stroke="#4A6B82" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="14" cy="28" r="2.5" fill="#16A34A" />
                          <path d="M20 28H36" stroke="#4A6B82" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="14" cy="36" r="2.5" fill="#16A34A" />
                          <path d="M20 36H36" stroke="#4A6B82" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="14" cy="44" r="2.5" fill="#16A34A" />
                          <path d="M20 44H32" stroke="#4A6B82" strokeWidth="2" strokeLinecap="round" />
                          {/* Top Brass Clip */}
                          <rect x="16" y="2" width="16" height="8" rx="2" fill="#D4AF37" stroke="#997A15" strokeWidth="1" />
                          <circle cx="24" cy="4" r="1.5" fill="#FFF" opacity="0.6" />
                        </svg>
                      </div>

                      {/* Header Titles */}
                      <div className="flex flex-col items-start">
                        {/* 🌿 NSC 🌿 */}
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-serif italic font-bold tracking-widest text-[#173F23] uppercase">
                          <span>🌿</span>
                          <span>NSC</span>
                          <span>🌿</span>
                        </div>

                        {/* Membership Form Cursive Calligraphy */}
                        <h2 className="font-calligraphy text-3xl sm:text-4xl md:text-5xl text-[#85192D] tracking-normal leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                          Membership Form
                        </h2>
                      </div>
                    </div>

                    {/* Subtitle Pill with Radiant Sunburst Rays: 彡 Join our team and be part of the NSC journey ミ */}
                    <div className="relative inline-flex items-center justify-center gap-1.5 sm:gap-2 mt-2 px-3.5 sm:px-5 py-1 sm:py-1.5 rounded-full bg-[#FFF9ED] border border-[#E5B246] shadow-[0_2px_6px_rgba(229,178,70,0.15)]">
                      <span className="text-[#E5A826] text-xs sm:text-sm font-bold select-none" aria-hidden="true">
                        彡
                      </span>
                      <p className="text-[11px] sm:text-xs md:text-[13px] font-semibold text-stone-900 tracking-tight">
                        Join our team and be part of the NSC journey
                      </p>
                      <span className="text-[#E5A826] text-xs sm:text-sm font-bold select-none" aria-hidden="true">
                        ミ
                      </span>
                    </div>
                  </div>

                  {/* Error Notification Banner */}
                  {errorMessage && (
                    <div
                      role="alert"
                      className="mb-4 p-3 rounded-xl bg-red-100/95 border border-red-300 text-red-900 text-xs sm:text-sm flex items-start gap-2 shadow-sm"
                    >
                      <span className="text-base shrink-0" aria-hidden="true">⚠️</span>
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {!isSuccess ? (
                    <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
                      {/* Row 1: First Name & Last Name (Side by Side) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <label
                            htmlFor="first-name"
                            className="block text-xs sm:text-sm font-bold text-stone-800 mb-1"
                          >
                            <span className="inline-block mr-1 text-stone-700" aria-hidden="true">👤</span>
                            First Name <span className="text-red-600 font-bold">*</span>
                          </label>
                          <input
                            id="first-name"
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Enter your first name"
                            className={`w-full px-4 py-2.5 sm:py-3 rounded-full bg-white border text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#85192D]/30 focus:border-[#85192D] shadow-xs transition-all ${
                              fieldErrors.firstName ? "border-red-500 bg-red-50/70" : "border-[#E5DAC6]"
                            }`}
                          />
                          {fieldErrors.firstName && (
                            <p className="mt-1 text-[11px] text-red-700 font-medium">
                              {fieldErrors.firstName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="last-name"
                            className="block text-xs sm:text-sm font-bold text-stone-800 mb-1"
                          >
                            <span className="inline-block mr-1 text-stone-700" aria-hidden="true">👤</span>
                            Last Name <span className="text-red-600 font-bold">*</span>
                          </label>
                          <input
                            id="last-name"
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Enter your last name"
                            className={`w-full px-4 py-2.5 sm:py-3 rounded-full bg-white border text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#85192D]/30 focus:border-[#85192D] shadow-xs transition-all ${
                              fieldErrors.lastName ? "border-red-500 bg-red-50/70" : "border-[#E5DAC6]"
                            }`}
                          />
                          {fieldErrors.lastName && (
                            <p className="mt-1 text-[11px] text-red-700 font-medium">
                              {fieldErrors.lastName}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Phone Number with Country Code Pill (DZ +213) */}
                      <div>
                        <label
                          htmlFor="phone-number"
                          className="block text-xs sm:text-sm font-bold text-stone-800 mb-1"
                        >
                          <span className="inline-block mr-1 text-[#85192D]" aria-hidden="true">📞</span>
                          Phone Number <span className="text-red-600 font-bold">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 sm:py-3 rounded-full bg-[#FAF3E5] border border-[#E5DAC6] text-stone-800 text-xs sm:text-sm font-bold shadow-xs select-none">
                            <span aria-hidden="true">🇩🇿</span>
                            <span>DZ</span>
                            <span>+213</span>
                            <span className="text-[10px] text-stone-500">⌵</span>
                          </div>
                          <input
                            id="phone-number"
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Example: 0550 12 34 56"
                            className={`flex-1 min-w-0 px-4 py-2.5 sm:py-3 rounded-full bg-white border text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#85192D]/30 focus:border-[#85192D] shadow-xs transition-all ${
                              fieldErrors.phone ? "border-red-500 bg-red-50/70" : "border-[#E5DAC6]"
                            }`}
                          />
                        </div>
                        {fieldErrors.phone && (
                          <p className="mt-1 text-[11px] text-red-700 font-medium">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>

                      {/* Row 3: Email Address */}
                      <div>
                        <label
                          htmlFor="email-address"
                          className="block text-xs sm:text-sm font-bold text-stone-800 mb-1"
                        >
                          <span className="inline-block mr-1 text-[#173F23]" aria-hidden="true">✉️</span>
                          Email Address <span className="text-red-600 font-bold">*</span>
                        </label>
                        <input
                          id="email-address"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your.email@example.com"
                          className={`w-full px-4 py-2.5 sm:py-3 rounded-full bg-white border text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#85192D]/30 focus:border-[#85192D] shadow-xs transition-all ${
                            fieldErrors.email ? "border-red-500 bg-red-50/70" : "border-[#E5DAC6]"
                          }`}
                        />
                        {fieldErrors.email && (
                          <p className="mt-1 text-[11px] text-red-700 font-medium">
                            {fieldErrors.email}
                          </p>
                        )}
                      </div>

                      {/* Row 4: Department Selection with 6 Polished Cards */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-xs sm:text-sm font-bold text-stone-800">
                            <span className="inline-block mr-1 text-[#85192D]" aria-hidden="true">📚</span>
                            Choose your Department <span className="text-red-600 font-bold">*</span>
                          </label>
                          <span className="text-[11px] text-stone-500 font-medium">
                            Multiple choices allowed
                          </span>
                        </div>

                        {/* 6 Direct Department Selection Cards Matching Reference Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                          {DEPARTMENTS.map((dept) => {
                            const isSelected = selectedDepartments.includes(dept.id);
                            return (
                              <button
                                key={dept.id}
                                type="button"
                                onClick={() => toggleDepartment(dept.id)}
                                aria-pressed={isSelected}
                                className={`group relative flex items-center justify-between p-2 sm:p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer select-none text-left ${
                                  isSelected
                                    ? "bg-white border-[#85192D] shadow-[0_4px_12px_rgba(133,25,45,0.18)] ring-2 ring-[#85192D]/25 scale-[1.02]"
                                    : "bg-white/95 border-[#E5DAC6] hover:border-[#85192D]/50 hover:bg-white hover:scale-[1.01] shadow-2xs"
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0 pr-1">
                                  <span
                                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center text-sm shrink-0 shadow-2xs transition-transform group-hover:scale-105"
                                    style={{ backgroundColor: dept.lightBg, color: dept.color }}
                                    aria-hidden="true"
                                  >
                                    {dept.icon}
                                  </span>
                                  <span className="text-xs sm:text-[13px] font-bold text-stone-900 truncate">
                                    {dept.name}
                                  </span>
                                </div>

                                {/* Rounded Checkbox */}
                                <div
                                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                                    isSelected
                                      ? "bg-[#85192D] border-[#85192D] text-white"
                                      : "border-[#D1C7B7] bg-[#FAF6EE]"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {isSelected && <span className="text-xs font-black">✓</span>}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {fieldErrors.departments && (
                          <p className="mt-1.5 text-[11px] text-red-700 font-medium">
                            {fieldErrors.departments}
                          </p>
                        )}
                      </div>

                      {/* Row 5: Submit Button with Radiant Yellow Sparkle Doodles */}
                      <div className="pt-3 flex flex-col items-center">
                        <div className="relative inline-flex items-center justify-center">
                          {/* Left Yellow Sparkle Doodle */}
                          <div
                            aria-hidden="true"
                            className="absolute -left-10 sm:-left-12 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none select-none"
                          >
                            <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none">
                              <path d="M24 28C18 24 14 18 10 10" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                              <path d="M28 16H8" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                              <path d="M24 4C18 8 14 14 10 22" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                            </svg>
                          </div>

                          {/* Submit Button */}
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="group relative inline-flex items-center justify-center gap-3 px-8 sm:px-12 py-3 sm:py-3.5 rounded-full font-serif font-black text-sm sm:text-base text-white tracking-wide shadow-[0_10px_24px_rgba(122,19,38,0.55)] hover:shadow-[0_14px_30px_rgba(122,19,38,0.7)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                            style={{
                              background:
                                "linear-gradient(135deg, #6B1020 0%, #85192D 45%, #9C1F36 100%)",
                              border: "1px solid rgba(255, 215, 0, 0.35)",
                            }}
                          >
                            <span className="text-lg group-hover:translate-x-1 transition-transform" aria-hidden="true">
                              {isSubmitting ? "⏳" : "✈️"}
                            </span>
                            <span>{isSubmitting ? "Submitting Application..." : "Become a Member"}</span>
                          </button>

                          {/* Right Yellow Sparkle Doodle */}
                          <div
                            aria-hidden="true"
                            className="absolute -right-10 sm:-right-12 top-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none select-none scale-x-[-1]"
                          >
                            <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none">
                              <path d="M24 28C18 24 14 18 10 10" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                              <path d="M28 16H8" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                              <path d="M24 4C18 8 14 14 10 22" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
                            </svg>
                          </div>
                        </div>

                        {/* Privacy & Security Note */}
                        <div className="flex items-center gap-1.5 mt-3 text-[11px] text-stone-600 font-medium text-center select-none">
                          <span aria-hidden="true">🔒</span>
                          <span>Your information is secure and will only be used by NSC.</span>
                        </div>
                      </div>
                    </form>
                  ) : (
                    /* Celebratory Success State */
                    <div className="py-6 sm:py-8 text-center space-y-4">
                      <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center text-3xl shadow-md">
                        🎉
                      </div>

                      <div>
                        <h3 className="text-2xl sm:text-3xl font-serif font-black text-[#173F23]">
                          Welcome to the NSC Family!
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
                          Congratulations, <strong className="text-stone-900">{successData?.name}</strong>! Your application has been recorded and your official membership card is ready.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#FAF5EB]/90 border border-[#D8C7AA] text-left text-xs space-y-1.5 max-w-sm mx-auto shadow-inner">
                        <p className="font-bold text-stone-800">
                          Application ID: <span className="font-mono text-emerald-800 font-bold">{successData?.id}</span>
                        </p>
                        <p className="text-stone-700">
                          <strong>Selected Departments:</strong> {successData?.depts.join(", ")}
                        </p>
                        <p className="text-stone-500 text-[11px]">
                          Your official membership card is displayed on the right. You can print or save it anytime!
                        </p>
                      </div>

                      {/* Action Buttons: Print Card & Submit Another */}
                      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#85192D] hover:bg-[#9E1F37] text-white font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          <span aria-hidden="true">🖨️</span>
                          <span>Print / Save Member Card</span>
                        </button>
                        <button
                          type="button"
                          onClick={resetForm}
                          className="px-6 py-2.5 rounded-full bg-[#173F23] hover:bg-[#1E4D2B] text-amber-50 font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          Submit Another Application
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 
              RIGHT COLUMN:
              - Official NSC Member Card (placed directly here, mascot deleted as requested)
            */}
            <div className="lg:col-span-5 w-full flex flex-col items-center justify-start select-none relative pt-4 lg:pt-0 space-y-4">
              {/* 1. Speech Bubble Callout */}
              <div className="relative w-full max-w-[340px] sm:max-w-[380px] aspect-[1550/1100] z-20 filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]">
                <Image
                  src="/assets/nsc/be-a-member/panels/speech_bubble_blank.png"
                  alt=""
                  fill
                  className="object-contain pointer-events-none"
                  priority
                />
                <div className="absolute inset-0 px-8 sm:px-10 pt-7 sm:pt-8 pb-13 sm:pb-15 flex flex-col justify-center items-center text-center">
                  {!isSuccess ? (
                    <>
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span className="text-xl sm:text-2xl text-red-600" aria-hidden="true">📢</span>
                        <span className="font-serif font-black text-sm sm:text-base text-stone-900 tracking-tight">
                          Live <strong className="text-[#85192D]">Member Card</strong>
                        </span>
                      </div>
                      <p className="text-stone-800 text-xs sm:text-[12.5px] font-semibold leading-snug max-w-[240px]">
                        Fill in your details to watch your official NSC Member Card generate live!
                      </p>
                      <div className="mt-1 text-xs text-[#85192D] font-bold" aria-hidden="true">
                        ✦ 🌿 ✦
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <span className="text-xl sm:text-2xl" aria-hidden="true">🎉</span>
                        <span className="font-serif font-black text-sm sm:text-base text-stone-900 tracking-tight">
                          Welcome <strong className="text-[#85192D]">{firstName || "to NSC"}!</strong>
                        </span>
                      </div>
                      <p className="text-stone-800 text-xs sm:text-[12.5px] font-semibold leading-snug max-w-[240px]">
                        Congratulations on joining NSC! Your official member card is ready to print or save.
                      </p>
                      <div className="mt-1 text-xs text-[#16A34A] font-bold" aria-hidden="true">
                        ★ OFFICIAL MEMBER ★
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 2. THE MEMBER CARD — placed here in place of the mascot! */}
              <div className="relative z-10 w-full flex justify-center hover:scale-[1.02] transition-transform duration-300">
                <NscMemberCard
                  firstName={firstName}
                  lastName={lastName}
                  phone={phone}
                  email={email}
                  selectedDepartments={isSuccess && successData ? successData.depts : selectedDepartments}
                  memberId={isSuccess && successData ? successData.id : undefined}
                  isVerified={isSuccess}
                  academicYear="2026 / 2027"
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* 4. Shared NSC Scrapbook Footer */}
      <Footer />
    </div>
  );
}
