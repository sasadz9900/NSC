"use client";

import React, { useState } from "react";
import Link from "next/link";

interface NavbarProps {
  onContactClick?: () => void;
}

export function Navbar({ onContactClick }: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Discovery", href: "#discovery" },
    { label: "Expeditions", href: "#expeditions" },
    { label: "Initiatives", href: "#initiatives" },
    { label: "About", href: "#welcome" },
  ];

  const handleLinkClick = (href: string) => {
    setIsMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 px-5 sm:px-8 py-4 sm:py-5 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent backdrop-blur-[2px]">
        {/* Logo (left) */}
        <Link
          href="/"
          className="flex items-center gap-2 sm:gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nsc-bioluminescent rounded"
        >
          <span className="font-heading text-[21px] sm:text-[26px] tracking-tight text-white group-hover:opacity-80 transition-opacity">
            NS Club<span className="text-xs align-top ml-0.5 font-sans">®</span>
          </span>
          <span
            className="text-[25px] sm:text-[30px] text-nsc-bioluminescent select-none leading-none -mt-1 group-hover:rotate-45 transition-transform duration-300"
            style={{ letterSpacing: "-0.02em" }}
          >
            ✳︎
          </span>
        </Link>

        {/* Desktop Nav Links (center, hidden below md) */}
        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center text-[20px] lg:text-[23px] text-white font-body"
        >
          {navLinks.map((link, index) => (
            <React.Fragment key={link.label}>
              <a
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="hover:opacity-60 transition-opacity cursor-pointer px-1"
              >
                {link.label}
              </a>
              {index < navLinks.length - 1 && (
                <span className="opacity-40 select-none mr-2">, </span>
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Desktop CTA (right, hidden below md) */}
        <div className="hidden md:flex items-center">
          <a
            href="#contact"
            onClick={(e) => {
              if (onContactClick) {
                e.preventDefault();
                onContactClick();
              }
            }}
            className="text-[20px] lg:text-[23px] text-white underline underline-offset-4 hover:opacity-60 transition-opacity font-body cursor-pointer"
          >
            Get in touch
          </a>
        </div>

        {/* Mobile Hamburger Button (visible below md) */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden flex flex-col justify-center items-center w-10 h-10 gap-[5px] z-50 cursor-pointer focus-visible:outline-none"
        >
          <span
            className={`w-6 h-[2px] bg-white transition-all duration-300 ${
              isMobileMenuOpen ? "rotate-45 translate-y-[7px]" : ""
            }`}
          />
          <span
            className={`w-6 h-[2px] bg-white transition-opacity duration-300 ${
              isMobileMenuOpen ? "opacity-0" : "opacity-100"
            }`}
          />
          <span
            className={`w-6 h-[2px] bg-white transition-all duration-300 ${
              isMobileMenuOpen ? "-rotate-45 -translate-y-[7px]" : ""
            }`}
          />
        </button>
      </header>

      {/* Mobile Overlay Menu */}
      <div
        className={`fixed inset-0 z-40 bg-black/95 backdrop-blur-md flex flex-col justify-center items-start px-8 gap-8 transition-opacity duration-300 md:hidden ${
          isMobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <span className="font-mono text-xs uppercase tracking-widest text-nsc-bioluminescent mb-2">
          Natural Sciences Club • Blida 1
        </span>

        {navLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick(link.href);
            }}
            className="text-[32px] font-medium text-white hover:text-nsc-bioluminescent transition-colors font-body"
          >
            {link.label}
          </a>
        ))}

        <a
          href="#contact"
          onClick={(e) => {
            setIsMobileMenuOpen(false);
            if (onContactClick) {
              e.preventDefault();
              onContactClick();
            }
          }}
          className="text-[32px] font-medium text-nsc-bioluminescent underline underline-offset-4 font-body mt-4"
        >
          Get in touch
        </a>
      </div>
    </>
  );
}

