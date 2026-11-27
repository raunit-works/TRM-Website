"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  CircleCheck,
  ClipboardList,
  Handshake,
  HeartPulse,
  Network,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { servicePillars } from "@/data/servicePage";

function DetailPanel({
  icon: Icon,
  label,
  accent = "teal",
  children,
}: {
  icon: typeof HeartPulse;
  label: string;
  accent?: "teal" | "green";
  children: React.ReactNode;
}) {
  const badgeClasses =
    accent === "green"
      ? "bg-[#F5F7F2] text-[#006D77] ring-1 ring-[#006D77]/20"
      : "bg-svc-mint-bg text-svc-green-healthcare ring-1 ring-svc-teal-blue/20";

  return (
    <div className="group/panel h-full rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2]/70 p-4.5 transition-all duration-200 hover:border-[#006D77]/30 hover:bg-white hover:shadow-[0_10px_26px_rgba(11,41,66,0.05)] sm:p-5">
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover/panel:scale-105 ${badgeClasses}`}
        >
          <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={1.9} />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B2942]">
          {label}
        </p>
      </div>
      <div className="mt-3 text-[13.5px] leading-[1.6] text-svc-navy/75 sm:text-[14px]">
        {children}
      </div>
    </div>
  );
}

export function ServiceDetails() {
  const [activeNavId, setActiveNavId] = useState<string>(
    servicePillars[0]?.id ?? ""
  );
  // On mobile (< lg), allow toggling full panel details cleanly while keeping desktop fully expanded
  const [expandedMobileIds, setExpandedMobileIds] = useState<
    Record<string, boolean>
  >({});

  const toggleMobileDetails = (id: string) => {
    setExpandedMobileIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleJumpToService = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    setActiveNavId(id);
    setExpandedMobileIds((prev) => ({ ...prev, [id]: true }));
    const target = document.getElementById(`detail-${id}`);
    if (target) {
      e.preventDefault();
      window.history.pushState(null, "", `#detail-${id}`);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleBackToPillars = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("services");
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="services-details"
      aria-labelledby="services-details-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Top 2-Column Header */}
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                In detail
              </p>
            </div>

            <h2
              id="services-details-heading"
              className="max-w-[18ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
            >
              A complete system, built around your practice.
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <p className="max-w-[46ch] text-[15px] leading-[1.68] text-svc-navy/70 sm:text-[16px]">
              Each pillar has a defined scope, clear deliverables and a specific
              point where your clinical review is required. Here is what that
              looks like in practice.
            </p>
          </ScrollReveal>
        </div>

        {/* Interactive Quick-Jump Service Navigator */}
        <ScrollReveal staggerDelay={160} className="mt-8 sm:mt-10">
          <nav
            aria-label="Jump to service breakdown"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2]/80 p-2"
          >
            {servicePillars.map((pillar) => {
              const formattedNum = String(pillar.number).padStart(2, "0");
              const isSelected = activeNavId === pillar.id;
              return (
                <a
                  key={pillar.id}
                  href={`#detail-${pillar.id}`}
                  onClick={(e) => handleJumpToService(e, pillar.id)}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-[12.5px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare ${
                    isSelected
                      ? "bg-[#006D77] text-white shadow-xs"
                      : "bg-white text-svc-navy/80 hover:bg-[#F5F7F2] hover:text-[#006D77]"
                  }`}
                >
                  <span
                    className={
                      isSelected ? "text-white" : "text-svc-green-healthcare"
                    }
                  >
                    {formattedNum}
                  </span>
                  <span className="truncate max-w-[200px] sm:max-w-none">
                    {pillar.title}
                  </span>
                </a>
              );
            })}
          </nav>
        </ScrollReveal>

        {/* Detailed Service Cards Stack */}
        <div className="mt-8 space-y-6 lg:mt-10 lg:space-y-8">
          {servicePillars.map((pillar) => {
            const detail = pillar.detail;
            const formattedNum = String(pillar.number).padStart(2, "0");
            const isMobileExpanded = Boolean(expandedMobileIds[pillar.id]);

            return (
              <ScrollReveal
                key={pillar.id}
                className="group relative overflow-hidden rounded-[26px] border border-[#DCE5E1] bg-white p-5 shadow-[0_12px_36px_rgba(11,41,66,0.045)] transition-all duration-300 hover:border-svc-green-healthcare/35 hover:shadow-[0_20px_48px_rgba(11,41,66,0.075)] sm:p-7 lg:p-9"
                staggerDelay={80}
              >
                {/* Top Brand Gradient Rim */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare opacity-85 transition-opacity duration-300 group-hover:opacity-100"
                />

                <div id={`detail-${pillar.id}`} className="scroll-mt-32">
                  {/* Card Header Row */}
                  <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5 sm:items-center sm:gap-4">
                      <span className="select-none text-[34px] font-extrabold leading-none tracking-[-0.05em] text-svc-navy/50 transition-colors duration-300 group-hover:text-svc-green-healthcare/60 sm:text-[44px]">
                        {formattedNum}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-svc-green-healthcare">
                          Service {formattedNum}
                        </p>
                        <h3 className="mt-0.5 text-[20px] font-extrabold leading-[1.2] tracking-[-0.025em] text-svc-navy sm:text-[25px]">
                          {pillar.title}
                        </h3>
                      </div>
                    </div>

                    {/* Desktop Quick Action & Back-to-Top Links */}
                    <div className="hidden items-center gap-2.5 sm:flex">
                      <a
                        href="#services"
                        onClick={handleBackToPillars}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5 text-[12px] font-semibold text-svc-navy/75 transition-colors hover:border-[#006D77]/30 hover:bg-[#F5F7F2] hover:text-[#006D77]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                        <span>All Pillars</span>
                      </a>

                      <Link
                        href="/contact#enquiry"
                        className="group/cta inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#006D77] px-4 py-1.5 text-[12.5px] font-bold text-white shadow-xs transition-all duration-200 hover:bg-[#00565E]"
                      >
                        <span>Enquire</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Summary Copy */}
                  <p className="mt-4 max-w-[74ch] text-[15px] leading-[1.68] text-svc-navy/75 sm:text-[16px]">
                    {detail.summary}
                  </p>

                  {/* 2-Column Structured Breakdown (Left: Includes + System Fit | Right: 2x2 Matrix) */}
                  <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-8">
                    {/* Left Column */}
                    <div className="flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                          What this service includes
                        </p>
                        <ul className="mt-3.5 space-y-2.5">
                          {detail.includes.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <CircleCheck
                                aria-hidden="true"
                                className="mt-0.5 h-4 w-4 shrink-0 text-svc-green-healthcare"
                                strokeWidth={2.2}
                              />
                              <span className="text-[14px] leading-[1.58] text-svc-navy/80 sm:text-[14.5px]">
                                {item}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Mobile Expand/Collapse Toggle (Matches Reference Mobile Mockup) */}
                      <div className="mt-4 lg:hidden">
                        <button
                          type="button"
                          onClick={() => toggleMobileDetails(pillar.id)}
                          aria-expanded={isMobileExpanded}
                          className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-svc-green-healthcare transition-colors hover:text-svc-green-healthcare"
                        >
                          <span>
                            {isMobileExpanded
                              ? "Hide workflow details"
                              : "Explore details"}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isMobileExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {/* How It Fits The System Callout */}
                      <div
                        className={`mt-5 items-start gap-3 rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2]/75 p-4 ${
                          isMobileExpanded ? "flex" : "hidden lg:flex"
                        }`}
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#006D77] shadow-2xs">
                          <Network
                            aria-hidden="true"
                            className="h-4 w-4"
                            strokeWidth={2}
                          />
                        </span>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B2942]">
                            How it fits the system
                          </p>
                          <p className="mt-1 text-[13.5px] leading-[1.58] text-svc-navy/80">
                            {detail.systemFit}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Structured 2x2 Matrix + Your Involvement */}
                    <div
                      className={`grid gap-3.5 sm:grid-cols-2 ${
                        isMobileExpanded ? "grid" : "hidden lg:grid"
                      }`}
                    >
                      <DetailPanel
                        icon={HeartPulse}
                        label="Why it matters for doctors"
                        accent="green"
                      >
                        {detail.whyItMatters}
                      </DetailPanel>

                      <DetailPanel
                        icon={Handshake}
                        label="Talkreach handles"
                        accent="teal"
                      >
                        <ul className="space-y-1.5">
                          {detail.talkreachHandles.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-svc-teal-blue"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </DetailPanel>

                      <DetailPanel
                        icon={ClipboardList}
                        label="Deliverables"
                        accent="green"
                      >
                        <ul className="space-y-1.5">
                          {detail.deliverables.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-svc-green-healthcare"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </DetailPanel>

                      <DetailPanel
                        icon={ShieldCheck}
                        label="Clinical review"
                        accent="teal"
                      >
                        {detail.clinicalReview}
                      </DetailPanel>

                      <div className="sm:col-span-2">
                        <DetailPanel
                          icon={UserRound}
                          label="Your involvement"
                          accent="green"
                        >
                          {detail.doctorInvolvement}
                        </DetailPanel>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}