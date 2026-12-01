"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";

interface CertificateItem {
  id: number;
  title: string;
  src: string;
}

interface AwardItem {
  id: string;
  label: string;
  src: string;
  width: number;
  height: number;
  heightClass: string;
}

const CERTIFICATES: CertificateItem[] = [
  { id: 1, title: "Certificate of Appreciation — Saad Dahlab University", src: "/assets/nsc/page06/certificates/01_certificate.png" },
  { id: 2, title: "Science & Space Participation — Blida Scientific Association", src: "/assets/nsc/page06/certificates/02_certificate.png" },
  { id: 3, title: "Cultural Event Recognition — May 8 Memorial", src: "/assets/nsc/page06/certificates/03_certificate.png" },
  { id: 4, title: "Attestation de Participation — EL-BADR", src: "/assets/nsc/page06/certificates/04_certificate.png" },
  { id: 5, title: "Certificate of Completion — Club Bibliophiles", src: "/assets/nsc/page06/certificates/05_certificate.png" },
  { id: 6, title: "Attestation de Participation — Earth Day (SNV)", src: "/assets/nsc/page06/certificates/06_certificate.png" },
  { id: 7, title: "Attestation de Participation — EL-BADR Relais", src: "/assets/nsc/page06/certificates/07_certificate.png" },
  { id: 8, title: "University Rector Recognition — Blida 1", src: "/assets/nsc/page06/certificates/08_certificate.png" },
  { id: 9, title: "March 8 Civic Contribution — Blida 1", src: "/assets/nsc/page06/certificates/09_certificate.png" },
  { id: 10, title: "NSC Commendation Certificate — Blida 1", src: "/assets/nsc/page06/certificates/10_certificate.png" },
];

const LEFT_AWARDS: AwardItem[] = [
  { id: "a01", label: "Classic Silver & Gold Cup", src: "/assets/nsc/page06/awards/clean/award_01.png", width: 336, height: 900, heightClass: "h-26 sm:h-32 md:h-36 lg:h-40" },
  { id: "a02", label: "Athletic Figure Trophy", src: "/assets/nsc/page06/awards/clean/award_02.png", width: 408, height: 900, heightClass: "h-24 sm:h-30 md:h-34 lg:h-38" },
  { id: "a03", label: "Merit Recognition Plaque", src: "/assets/nsc/page06/awards/clean/award_03.png", width: 530, height: 634, heightClass: "h-22 sm:h-26 md:h-30 lg:h-34" },
  { id: "a04", label: "Two-Tier Championship Cup", src: "/assets/nsc/page06/awards/clean/award_04.png", width: 448, height: 900, heightClass: "h-26 sm:h-32 md:h-36 lg:h-40" },
  { id: "a05", label: "Sports Player Trophy", src: "/assets/nsc/page06/awards/clean/award_05.png", width: 450, height: 900, heightClass: "h-24 sm:h-30 md:h-34 lg:h-38" },
];

const RIGHT_AWARDS: AwardItem[] = [
  { id: "a06", label: "Gold Rounded Handle Cup", src: "/assets/nsc/page06/awards/clean/award_06.png", width: 384, height: 900, heightClass: "h-24 sm:h-30 md:h-34 lg:h-38" },
  { id: "a07", label: "Chalice Trophy Cup", src: "/assets/nsc/page06/awards/clean/award_07.png", width: 358, height: 900, heightClass: "h-26 sm:h-32 md:h-36 lg:h-40" },
  { id: "a08", label: "Flared Ribbed Cup", src: "/assets/nsc/page06/awards/clean/award_08.png", width: 347, height: 900, heightClass: "h-26 sm:h-32 md:h-36 lg:h-40" },
  { id: "a09", label: "Slender Silver Cup", src: "/assets/nsc/page06/awards/clean/award_09.png", width: 308, height: 900, heightClass: "h-28 sm:h-34 md:h-38 lg:h-42" },
  { id: "a10", label: "Sculpted Gold Cup", src: "/assets/nsc/page06/awards/clean/award_10.png", width: 358, height: 900, heightClass: "h-26 sm:h-32 md:h-36 lg:h-40" },
  { id: "a11", label: "University Trail Trophy", src: "/assets/nsc/page06/awards/clean/award_11.png", width: 581, height: 802, heightClass: "h-24 sm:h-30 md:h-34 lg:h-38" },
];

export function AchievementsSection() {
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);

  useEffect(() => {
    if (!selectedCert) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedCert]);

  return (
    <section
      id="our-achievements"
      aria-label="Our Achievements"
      className="relative w-full overflow-hidden bg-[#07170e] text-white select-none"
    >
      {/* ── Secondary Alias Scroll Anchor ── */}
      <div
        id="achievements"
        className="absolute top-0 left-0 w-full h-0 pointer-events-none"
      />

      {/* ── Layer 1: Seamless Continuous Botanical Damask Wallpaper Pattern ── */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundColor: "#07170e",
          backgroundImage: `
            radial-gradient(ellipse 90% 80% at 50% 25%, rgba(14, 46, 26, 0.45) 0%, rgba(5, 18, 10, 0.95) 100%),
            url('/assets/nsc/page06/background/achievements_damask_pattern.png')
          `,
          backgroundRepeat: "repeat",
          backgroundSize: "cover, 90px 90px",
        }}
      />

      {/* ── Layer 2: Warm Ambient Gallery Spotlight ── */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] sm:w-[1200px] md:w-[1500px] h-[500px] sm:h-[650px] rounded-full pointer-events-none z-[2]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 10%, rgba(255,215,110,0.16) 0%, rgba(255,160,50,0.06) 50%, transparent 75%)",
        }}
      />

      {/* ── Layer 3: 4K Top Torn Parchment Border ── */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-14 sm:h-18 md:h-22 z-[5] pointer-events-none"
        style={{
          backgroundImage: `url('/assets/nsc/page06/clean_ui/clean_torn_paper_top.png')`,
          backgroundRepeat: "repeat-x",
          backgroundSize: "auto 100%",
          backgroundPosition: "top center",
        }}
      />

      {/* ── Layer 4: Upper-Left Bookshelf & Glowing Jar ── */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute top-6 left-0 w-36 md:w-52 lg:w-64 h-auto z-[4] pointer-events-none opacity-95"
      >
        <Image
          src="/assets/nsc/page06/clean_ui/corner_bookshelf.png"
          alt=""
          width={659}
          height={619}
          className="w-full h-auto object-contain object-left-top select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
        />
      </div>

      {/* ── Layer 5: Main Content Container ── */}
      {/* Top padding clears enlarged fixed floating navigation at every breakpoint */}
      <div className="relative z-10 w-full max-w-[1520px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-28 sm:pt-36 md:pt-42 lg:pt-46 pb-12 sm:pb-16">
        {/* ── 1. Main Title Banner ── */}
        <div className="flex flex-col items-center mb-6 sm:mb-8">
          <div className="relative inline-flex flex-col items-center max-w-xl sm:max-w-2xl md:max-w-3xl w-full">
            <div className="relative w-full flex items-center justify-center">
              <Image
                src="/assets/nsc/page06/clean_ui/main_title_banner.png"
                alt="OUR ACHIEVEMENTS — Every achievement tells a story."
                width={1444}
                height={570}
                className="w-auto h-24 sm:h-34 md:h-42 lg:h-48 max-w-full object-contain select-none drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
                priority
              />
            </div>
            <h2 className="sr-only">
              OUR ACHIEVEMENTS — Every achievement tells a story.
            </h2>
          </div>

          {/* ── 2. Statistics Badges: 10 Certificates — 5 Medals — 11 Awards ── */}
          <div className="mt-5 sm:mt-6 flex items-center justify-center w-full px-2">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:gap-4 lg:gap-5 max-w-4xl mx-auto">
              <div className="h-11 sm:h-13 md:h-15 lg:h-16 w-auto flex-shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <Image
                  src="/assets/nsc/page06/clean_ui/badge_10_certificates.png"
                  alt="10 Certificates"
                  width={895}
                  height={230}
                  className="h-full w-auto object-contain select-none"
                />
              </div>

              <div className="h-10 sm:h-12 md:h-14 lg:h-15 w-auto flex-shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <Image
                  src="/assets/nsc/page06/clean_ui/badge_5_medals.png"
                  alt="5 Medals"
                  width={587}
                  height={214}
                  className="h-full w-auto object-contain select-none"
                />
              </div>

              <div className="h-11 sm:h-13 md:h-15 lg:h-16 w-auto flex-shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <Image
                  src="/assets/nsc/page06/clean_ui/badge_11_awards.png"
                  alt="11 Awards"
                  width={842}
                  height={212}
                  className="h-full w-auto object-contain select-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. CERTIFICATES Sub-section Heading ── */}
        <div className="relative flex items-center justify-center my-6 sm:my-8 max-w-5xl mx-auto px-4">
          <div
            aria-hidden="true"
            className="flex-1 h-[2px] rounded-full"
            style={{
              background: "linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.4) 40%, #e5c158 100%)",
              boxShadow: "0 0 6px rgba(229,193,88,0.5)",
            }}
          />
          <div className="px-3 sm:px-6 flex-shrink-0">
            <Image
              src="/assets/nsc/page06/clean_ui/cert_ribbon.png"
              alt="CERTIFICATES"
              width={768}
              height={164}
              className="h-9 sm:h-12 md:h-14 w-auto object-contain select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
            />
            <h3 className="sr-only">CERTIFICATES</h3>
          </div>
          <div
            aria-hidden="true"
            className="flex-1 h-[2px] rounded-full"
            style={{
              background: "linear-gradient(90deg, #e5c158 0%, rgba(212,175,55,0.4) 60%, transparent 100%)",
              boxShadow: "0 0 6px rgba(229,193,88,0.5)",
            }}
          />
        </div>

        {/* ── 4. 10 Original Certificates Grid (5 Desktop Columns × 2 Rows) ── */}
        <div className="mb-14 sm:mb-20 max-w-[1400px] mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5 lg:gap-6">
            {CERTIFICATES.map((cert) => (
              <button
                key={cert.id}
                type="button"
                onClick={() => setSelectedCert(cert)}
                aria-label={`Inspect ${cert.title}`}
                className="group relative overflow-hidden rounded-sm bg-[#0c1c11]/90 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                style={{ aspectRatio: "4/3" }}
              >
                {/* Walnut & Gold Picture Frame */}
                <div
                  className="absolute inset-0 z-10 pointer-events-none rounded-sm"
                  style={{
                    boxShadow:
                      "inset 0 0 0 3px #3d1f0d, inset 0 0 0 5px #c8a25a, inset 0 0 0 6.5px #1a0d05, 0 8px 24px rgba(0,0,0,0.65)",
                    border: "2px solid #231106",
                  }}
                />

                {/* Green Enamel Pushpin */}
                <span
                  aria-hidden="true"
                  className="absolute top-1 left-1/2 -translate-x-1/2 z-20 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                  style={{
                    background: "radial-gradient(circle at 35% 35%, #86efac 0%, #15803d 60%, #052e16 100%)",
                    border: "1px solid #4ade80",
                  }}
                />

                {/* Original Certificate Photo */}
                <div className="relative w-full h-full p-2">
                  <Image
                    src={cert.src}
                    alt={cert.title}
                    fill
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 260px"
                    className="object-contain p-1.5 transition-transform duration-300 group-hover:scale-103"
                  />
                </div>

                {/* Hover Zoom Hint */}
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 z-20 p-1.5 rounded-full bg-black/75 text-amber-200 border border-amber-300/40 shadow">
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── 5. AWARDS & MEDALS Banner ── */}
        <div className="flex flex-col items-center mb-8 sm:mb-10">
          <div className="relative inline-flex flex-col items-center max-w-xl sm:max-w-2xl md:max-w-3xl w-full">
            <Image
              src="/assets/nsc/page06/clean_ui/awards_banner.png"
              alt="AWARDS & MEDALS — A shelf full of stories, effort and proud moments."
              width={1454}
              height={492}
              className="w-auto h-24 sm:h-32 md:h-38 lg:h-44 max-w-full object-contain select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
            />
            <h3 className="sr-only">
              AWARDS &amp; MEDALS — A shelf full of stories, effort and proud moments.
            </h3>
          </div>
        </div>

        {/* ── 6. Exhibition Shelf (11 Real Awards + Center 5-Medal Rack) ── */}
        <div className="relative w-full max-w-[1540px] mx-auto">
          <div
            aria-hidden="true"
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-4/5 h-44 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 65% 85% at 50% 100%, rgba(255,210,120,0.18) 0%, transparent 75%)",
            }}
          />

          <div className="overflow-x-auto pb-4 no-scrollbar touch-pan-x">
            <div className="inline-block min-w-full">
              {/* Trophies & Medal Rack Baseline Row */}
              <div
                className="relative flex flex-nowrap items-end justify-center px-2 sm:px-3 mx-auto gap-1 sm:gap-1.5 md:gap-2 lg:gap-2.5"
                style={{ minWidth: "max-content" }}
              >
                {/* Left 5 Awards */}
                {LEFT_AWARDS.map((award) => (
                  <div
                    key={award.id}
                    className="group relative flex flex-col items-center justify-end flex-shrink-0"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4/5 h-2.5 rounded-full pointer-events-none z-10"
                      style={{
                        background:
                          "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 60%, transparent 85%)",
                        filter: "blur(2px)",
                        transform: "translateX(-50%) scaleY(0.4)",
                      }}
                    />
                    <div className={`relative ${award.heightClass} w-auto flex items-end z-15 transition-transform duration-200 group-hover:-translate-y-1`}>
                      <Image
                        src={award.src}
                        alt={award.label}
                        width={award.width}
                        height={award.height}
                        className="h-full w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                      />
                    </div>
                  </div>
                ))}

                {/* Center 5 Algerian Merit Medals Rack */}
                <div className="relative flex flex-col items-center justify-end flex-shrink-0 px-1 sm:px-1.5">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[95%] h-3 rounded-full pointer-events-none z-10"
                    style={{
                      background:
                        "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 65%, transparent 85%)",
                      filter: "blur(2.5px)",
                      transform: "translateX(-50%) scaleY(0.4)",
                    }}
                  />
                  <div className="relative h-28 sm:h-34 md:h-38 lg:h-42 w-auto flex items-end z-15">
                    <Image
                      src="/assets/nsc/page06/medals/rack_with_5_medals_authoritative.png"
                      alt="Five Algerian Merit Gold Medals on Wooden Display Rack"
                      width={1485}
                      height={605}
                      className="h-full w-auto object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.7)]"
                    />
                  </div>
                </div>

                {/* Right 6 Awards */}
                {RIGHT_AWARDS.map((award) => (
                  <div
                    key={award.id}
                    className="group relative flex flex-col items-center justify-end flex-shrink-0"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4/5 h-2.5 rounded-full pointer-events-none z-10"
                      style={{
                        background:
                          "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 60%, transparent 85%)",
                        filter: "blur(2px)",
                        transform: "translateX(-50%) scaleY(0.4)",
                      }}
                    />
                    <div className={`relative ${award.heightClass} w-auto flex items-end z-15 transition-transform duration-200 group-hover:-translate-y-1`}>
                      <Image
                        src={award.src}
                        alt={award.label}
                        width={award.width}
                        height={award.height}
                        className="h-full w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Continuous Horizontal Wooden Shelf Structure */}
              <div className="relative w-full z-10 mt-[-2px]">
                <div className="w-full h-7 sm:h-9 md:h-11 relative overflow-hidden rounded-sm shadow-[0_12px_24px_rgba(0,0,0,0.85)]">
                  <Image
                    src="/assets/nsc/page06/shelf/clean_wooden_shelf_plank.png"
                    alt="Wooden Exhibition Shelf"
                    fill
                    sizes="100vw"
                    className="object-cover object-top select-none pointer-events-none"
                    draggable={false}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="w-full h-5 sm:h-7 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(255,180,60,0.08) 50%, transparent 100%)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Layer 7: 4K Bottom Torn Parchment Border ── */}
      <div
        aria-hidden="true"
        className="relative w-full h-14 sm:h-18 md:h-22 z-[3] pointer-events-none mt-4 sm:mt-8"
        style={{
          backgroundImage: `url('/assets/nsc/page06/clean_ui/clean_torn_paper_bottom.png')`,
          backgroundRepeat: "repeat-x",
          backgroundSize: "auto 100%",
          backgroundPosition: "bottom center",
        }}
      />

      {/* ── Layer 8: Side Botanical Leaves Flanking Shelf ── */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute bottom-16 md:bottom-20 left-0 w-16 md:w-20 lg:w-24 h-auto z-[2] pointer-events-none opacity-95"
      >
        <Image
          src="/assets/nsc/page06/clean_ui/flower_bl.png"
          alt=""
          width={170}
          height={365}
          className="w-full h-auto object-contain object-left-bottom select-none"
        />
      </div>

      <div
        aria-hidden="true"
        className="hidden sm:block absolute bottom-16 md:bottom-20 right-0 w-16 md:w-20 lg:w-24 h-auto z-[2] pointer-events-none opacity-95"
      >
        <Image
          src="/assets/nsc/page06/clean_ui/flower_br.png"
          alt=""
          width={176}
          height={332}
          className="w-full h-auto object-contain object-right-bottom select-none"
        />
      </div>

      {/* ── Lightbox Modal for Certificate Inspection ── */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedCert.title}
          onClick={() => setSelectedCert(null)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#102216] border-2 border-[#c8a25a] rounded-xl p-4 sm:p-6 shadow-2xl flex flex-col items-center gap-4"
          >
            <button
              type="button"
              onClick={() => setSelectedCert(null)}
              aria-label="Close certificate preview"
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black text-amber-200 border border-amber-300/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative w-full aspect-[4/3] bg-black/40 rounded overflow-hidden">
              <Image
                src={selectedCert.src}
                alt={selectedCert.title}
                fill
                className="object-contain p-2"
              />
            </div>

            <p className="font-serif text-base sm:text-lg text-amber-100 text-center">
              {selectedCert.title}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default AchievementsSection;
