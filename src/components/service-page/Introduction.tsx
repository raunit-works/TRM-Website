"use client";

import React, { useState } from "react";
import {
  Target,
  MessageSquareText,
  FileCheck2,
  CalendarClock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

type ModuleItem = {
  id: string;
  title: string;
  body: string;
  tags: [string, string];
  Icon: LucideIcon;
};

const modules: readonly ModuleItem[] = [
  {
    id: "positioning",
    title: "Clear professional positioning",
    body: "Differentiating your expertise so patients and peers recognise your specific area of authority.",
    tags: ["Positioning", "Authority"],
    Icon: Target,
  },
  {
    id: "communication",
    title: "Consistent communication",
    body: "Maintaining a steady, professional voice across channels so your practice stays top of mind.",
    tags: ["Branding", "Engagement"],
    Icon: MessageSquareText,
  },
  {
    id: "education",
    title: "Relevant educational content",
    body: "Building patient trust through accurate, accessible information that addresses real concerns.",
    tags: ["Trust", "Education"],
    Icon: FileCheck2,
  },
  {
    id: "publishing",
    title: "Organised publishing",
    body: "Protecting doctor time with a structured calendar and approval workflow instead of ad-hoc posting.",
    tags: ["Workflow", "Approval"],
    Icon: CalendarClock,
  },
];

export function ServiceIntroduction() {
  const [activeId, setActiveId] = useState<string | null>(null);

  const handleCardClick = (id: string) => {
    setActiveId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="introduction"
      aria-labelledby="introduction-heading"
      className="relative isolate overflow-hidden bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Top 2-Column Editorial Header */}
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-14">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                The system, not the noise
              </p>
            </div>

            <h2
              id="introduction-heading"
              className="max-w-[17ch] text-[clamp(2rem,4.4vw,3.25rem)] font-extrabold leading-[1.09] tracking-[-0.04em] text-svc-navy"
            >
              A structured presence requires more than random posting.
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={130}>
            <p className="max-w-[46ch] text-[15.5px] leading-[1.68] text-svc-navy/75 sm:text-[16.5px]">
              Talkreach treats your digital presence as a system — not a series
              of disconnected posts. Each element reinforces your professional
              position and respects your clinical time.
              <CheckCircle2
                aria-hidden="true"
                className="ml-1.5 inline-block h-4 w-4 -translate-y-0.5 text-svc-green-healthcare"
              />
            </p>
          </ScrollReveal>
        </div>

        {/* 2x2 Desktop / Stacked Mobile System Cards Grid */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:mt-12 lg:gap-6">
          {modules.map((module, index) => {
            const { id, title, body, tags, Icon } = module;
            const stepNumber = String(index + 1).padStart(2, "0");
            const isActive = activeId === id;

            return (
              <ScrollReveal
                key={id}
                staggerDelay={140 + index * 80}
                className="h-full"
              >
                <button
                  type="button"
                  onClick={() => handleCardClick(id)}
                  aria-pressed={isActive}
                  className={`group relative flex h-full w-full cursor-pointer items-start gap-4 overflow-hidden rounded-[22px] border bg-white p-5 text-left transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 sm:gap-5 sm:p-6 lg:p-7 ${
                    isActive
                      ? "-translate-y-1 border-svc-green-healthcare/50 shadow-[0_18px_40px_rgba(11,41,66,0.09)] ring-2 ring-svc-green-healthcare/15"
                      : "border-[#DCE5E1] shadow-[0_8px_24px_rgba(11,41,66,0.04)] hover:-translate-y-1 hover:border-svc-green-healthcare/35 hover:shadow-[0_16px_36px_rgba(11,41,66,0.08)]"
                  }`}
                >
                  {/* Top Dark-Teal to Emerald Accent Rim */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare transition-opacity duration-300 ${
                      isActive
                        ? "opacity-100"
                        : "opacity-80 group-hover:opacity-100"
                    }`}
                  />

                  {/* Left Rounded Mint Icon Badge */}
                  <span
                    className={`mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 sm:h-14 sm:w-14 ${
                      isActive
                        ? "scale-105 border-svc-green-healthcare bg-svc-green-healthcare text-white shadow-sm"
                        : "border-[#DCE5E1] bg-[#F5F7F2] text-[#006D77] group-hover:scale-105 group-hover:border-svc-green-healthcare group-hover:bg-svc-green-healthcare group-hover:text-white"
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className="h-5 w-5 sm:h-6 sm:w-6"
                      strokeWidth={1.9}
                    />
                  </span>

                  {/* Right Content Column */}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16.5px] font-extrabold leading-[1.25] tracking-[-0.02em] text-svc-navy transition-colors duration-200 group-hover:text-[#006D77] sm:text-[18px]">
                      <span className="font-extrabold text-svc-green-healthcare">
                        {stepNumber}
                      </span>
                      <span className="mx-1.5 text-svc-green-healthcare/70">
                        ·
                      </span>
                      <span>{title}</span>
                    </h3>

                    <p className="mt-2 text-[14px] leading-[1.6] text-svc-navy/70 sm:text-[14.5px]">
                      {body}
                    </p>

                    {/* Bottom Pillar Tags + Subtle Directional Indicator */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 pt-0.5">
                      <p className="text-[12px] font-semibold tracking-[0.01em] text-svc-green-healthcare">
                        <span>{tags[0]}</span>
                        <span
                          aria-hidden="true"
                          className="mx-1.5 text-svc-navy/30"
                        >
                          ·
                        </span>
                        <span>{tags[1]}</span>
                      </p>

                      <ArrowRight
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-all duration-200 ${
                          isActive
                            ? "translate-x-0.5 text-svc-green-healthcare"
                            : "text-svc-navy/30 group-hover:translate-x-1 group-hover:text-svc-green-healthcare"
                        }`}
                      />
                    </div>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}