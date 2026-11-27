"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Camera,
  MessagesSquare,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { platforms } from "@/data/servicePage";

const platformIcons: Record<string, LucideIcon> = {
  Camera,
  Briefcase,
  PlayCircle,
  MessagesSquare,
};

const channelBadges: Record<string, string> = {
  instagram: "DISCOVERY",
  linkedin: "AUTHORITY",
  youtube: "EDUCATION",
  facebook: "LOCAL & ENQUIRY",
};

export function PlatformCoverage() {
  const [selectedPlatformId, setSelectedPlatformId] = useState<string | null>(
    null
  );
  const [activeFormat, setActiveFormat] = useState<{
    platformId: string;
    format: string;
  } | null>(null);

  const togglePlatform = (id: string) => {
    setSelectedPlatformId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="platform-coverage"
      aria-labelledby="platform-coverage-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Top 2-Column Editorial Header */}
        <div className="mb-10 grid gap-6 sm:mb-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-end lg:gap-16">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                Platform coverage
              </p>
            </div>

            <h2
              id="platform-coverage-heading"
              className="max-w-[18ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
            >
              The right approach for{" "}
              <span className="text-[#006D77]">every platform</span>
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <p className="max-w-[46ch] text-[15px] leading-[1.68] text-svc-navy/70 sm:text-[16px]">
              We adapt format, tone and cadence to each channel rather than
              posting the same asset everywhere. The mix is agreed around your
              audience and goals.
            </p>
          </ScrollReveal>
        </div>

        {/* 2x2 Responsive Platform Cards Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
          {platforms.map((platform, index) => {
            const Icon = platformIcons[platform.icon] ?? Camera;
            const isSelected = selectedPlatformId === platform.id;
            const channelBadge =
              channelBadges[platform.id.toLowerCase()] ||
              `CHANNEL 0${index + 1}`;

            const iconBadgeClasses =
              index % 2 === 0
                ? "border-[#DCE5E1] bg-[#F5F7F2] text-[#006D77] group-hover:border-[#006D77] group-hover:bg-[#006D77] group-hover:text-white"
                : "border-svc-teal-blue/20 bg-svc-teal-blue/10 text-svc-green-healthcare group-hover:border-svc-teal-blue group-hover:bg-svc-teal-blue group-hover:text-white";

            return (
              <ScrollReveal
                key={platform.id}
                staggerDelay={80 + index * 70}
                className="h-full"
              >
                <article
                  onClick={() => togglePlatform(platform.id)}
                  className={`group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] border bg-white p-6 transition-all duration-300 ease-out sm:p-7 ${
                    isSelected
                      ? "-translate-y-1 border-svc-green-healthcare/50 shadow-[0_20px_44px_rgba(11,41,66,0.09)] ring-2 ring-svc-green-healthcare/15"
                      : "border-[#DCE5E1] shadow-[0_10px_30px_rgba(15,23,42,0.04)] hover:-translate-y-1 hover:border-svc-green-healthcare/35 hover:shadow-[0_20px_44px_rgba(15,23,42,0.08)]"
                  }`}
                >
                  {/* Top Dark-Teal to Emerald Accent Rim */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare transition-opacity duration-300 ${
                      isSelected
                        ? "opacity-100"
                        : "opacity-85 group-hover:opacity-100"
                    }`}
                  />

                  <div>
                    {/* Top Row: Icon + Title + Dashed Connector + Channel Pill */}
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 group-hover:scale-105 sm:h-12 sm:w-12 ${iconBadgeClasses}`}
                      >
                        <Icon
                          aria-hidden="true"
                          className="h-5 w-5 sm:h-6 sm:w-6"
                          strokeWidth={1.9}
                        />
                      </span>

                      <h3 className="text-[18px] font-extrabold leading-[1.25] tracking-[-0.02em] text-svc-navy transition-colors duration-200 group-hover:text-[#006D77] sm:text-[19.5px]">
                        {platform.name}
                      </h3>

                      <div
                        aria-hidden="true"
                        className="hidden h-px flex-1 border-t border-dashed border-[#DCE5E1] sm:block"
                      />

                      <span className="ml-auto shrink-0 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#006D77] transition-colors duration-200 group-hover:bg-[#006D77] group-hover:text-white sm:ml-0">
                        {channelBadge}
                      </span>
                    </div>

                    {/* Platform Role Description */}
                    <p className="mt-4 text-[14px] leading-[1.65] text-svc-navy/75 sm:text-[14.5px]">
                      {platform.role}
                    </p>

                    {/* Content Formats Pill Selector */}
                    <div className="mt-5">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#596B75]">
                        Content formats
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {platform.formats.map((format) => {
                          const isFormatHighlighted =
                            activeFormat?.platformId === platform.id &&
                            activeFormat?.format === format;

                          return (
                            <button
                              key={format}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveFormat((prev) =>
                                  prev?.platformId === platform.id &&
                                  prev?.format === format
                                    ? null
                                    : { platformId: platform.id, format }
                                );
                              }}
                              aria-pressed={isFormatHighlighted}
                              className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare ${
                                isFormatHighlighted
                                  ? "border-[#006D77] bg-[#006D77] text-white shadow-2xs"
                                  : "border-[#DCE5E1] bg-[#F5F7F2]/75 text-[#0B2942] hover:border-[#006D77]/40 hover:bg-[#F5F7F2]"
                              }`}
                            >
                              {format}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Communication Strategy Footer */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#596B75]">
                      Communication strategy
                    </p>
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-svc-navy/70">
                      {platform.strategy}
                    </p>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Bottom Governance Note + Action Link */}
        <ScrollReveal className="mt-8 sm:mt-10" staggerDelay={160}>
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F7F2] text-[#006D77]">
                <ShieldCheck className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <p className="text-[13px] leading-[1.6] text-svc-navy/75 sm:text-[13.5px]">
                Platform availability and posting cadence are confirmed during
                onboarding. We only manage channels you approve, and all
                clinical content follows the same review gate regardless of
                platform.
              </p>
            </div>

            <Link
              href="/contact#enquiry"
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#006D77] px-4 py-2 text-[12.5px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#00565E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77] focus-visible:ring-offset-2"
            >
              <span>Discuss Channel Mix</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}