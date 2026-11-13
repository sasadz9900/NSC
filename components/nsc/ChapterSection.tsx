"use client";

import React from "react";
import { Sparkles, Microscope, Mountain, Users, Mail, ArrowUpRight } from "lucide-react";

export function ChapterSection() {
  const chapters = [
    {
      id: "discovery",
      num: "01",
      title: "Scientific Spheres",
      subtitle: "Biology • Botany • Ecology",
      icon: Microscope,
      description:
        "From molecular structures under the microscope to biodiversity cataloging across Algerian ecosystems, explore student research initiatives at the Faculty of Natural and Life Sciences.",
      accent: "text-nsc-bioluminescent",
      border: "hover:border-nsc-bioluminescent/50",
    },
    {
      id: "expeditions",
      num: "02",
      title: "Atlas Field Studies",
      subtitle: "Chréa National Park • Tell Atlas",
      icon: Mountain,
      description:
        "Field expeditions investigating local flora, geological karst formations, endemic cedar forests, and environmental conservation actions in the Blidean Atlas.",
      accent: "text-nsc-fossilAmber",
      border: "hover:border-nsc-fossilAmber/50",
    },
    {
      id: "initiatives",
      num: "03",
      title: "Workshops & Initiatives",
      subtitle: "University Collaboration • Science Outreach",
      icon: Users,
      description:
        "Annual scientific exhibitions, hands-on specimen dissection labs, ecological symposiums, and student-to-student academic tutoring sessions at University of Blida 1.",
      accent: "text-nsc-vitality",
      border: "hover:border-nsc-vitality/50",
    },
  ];

  return (
    <section className="relative w-full bg-nsc-obsidian py-24 px-5 sm:px-8 md:px-12 border-t border-nsc-slateMoss/60">
      <div className="max-w-6xl mx-auto">
        <div className="mb-16">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 text-[11px] font-mono tracking-widest uppercase bg-nsc-slateMoss/60 text-nsc-bioluminescent border border-nsc-emerald/40 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Chapters</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal text-nsc-calcifiedWhite tracking-tight mb-4">
            A Journey Through Natural Knowledge
          </h2>
          <p className="font-sans text-sm sm:text-base text-nsc-ashMuted max-w-2xl leading-relaxed">
            Discover the activities, research departments, and field exploration modules led by students of the University of Saad Dahlab Blida 1.
          </p>
        </div>

        {/* Chapters Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {chapters.map((ch) => {
            const Icon = ch.icon;
            return (
              <div
                key={ch.id}
                id={ch.id}
                className={`p-6 sm:p-8 bg-nsc-abyss/80 border border-nsc-slateMoss/60 rounded-sm transition-all duration-300 flex flex-col justify-between group ${ch.border}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="font-mono text-xs text-nsc-ashMuted/60">
                      {ch.num}
                    </span>
                    <div className="w-9 h-9 rounded border border-nsc-slateMoss bg-nsc-slateMoss/40 flex items-center justify-center text-nsc-calcifiedWhite group-hover:scale-110 transition-transform">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <span className={`font-mono text-[11px] uppercase tracking-wider block mb-2 ${ch.accent}`}>
                    {ch.subtitle}
                  </span>
                  <h3 className="font-serif text-2xl text-nsc-calcifiedWhite mb-3 group-hover:text-nsc-bioluminescent transition-colors">
                    {ch.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-nsc-ashMuted leading-relaxed">
                    {ch.description}
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-nsc-slateMoss/40 flex items-center justify-between text-xs font-mono text-nsc-ashMuted group-hover:text-nsc-calcifiedWhite transition-colors">
                  <span>Explore chapter</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Contact & Membership Banner */}
        <div
          id="contact"
          className="p-8 sm:p-12 border border-nsc-emerald/40 bg-gradient-to-r from-nsc-abyss via-nsc-deepForest/30 to-nsc-abyss flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-sm"
        >
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-nsc-bioluminescent block mb-2">
              University of Blida 1 • Join the Community
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-nsc-calcifiedWhite mb-2">
              Begin Your Journey with NS Club
            </h3>
            <p className="font-sans text-xs sm:text-sm text-nsc-ashMuted max-w-lg">
              Are you a student passionate about biology, botany, geology, or ecology? Connect with the club team to participate in upcoming field trips and research seminars.
            </p>
          </div>

          <a
            href="mailto:contact@nsc-blida.org"
            className="inline-flex items-center gap-2 px-6 py-3 bg-nsc-emerald text-white hover:bg-nsc-foliage transition-colors font-sans text-sm rounded-none border border-nsc-bioluminescent/40 whitespace-nowrap cursor-pointer shadow-lg"
          >
            <Mail className="w-4 h-4" />
            <span>Join or Contact Club</span>
          </a>
        </div>
      </div>
    </section>
  );
}
