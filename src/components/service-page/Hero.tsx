"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Compass,
  Activity,
  Network,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

function Glow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={[
        "pointer-events-none absolute rounded-full blur-[90px]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

type PillarItem = {
  id: string;
  icon: LucideIcon;
  label: string;
  caption: string;
  detail: string;
  accent: "green" | "teal";
  progressWidth: string;
  targetId: string;
};

const PILLARS: PillarItem[] = [
  {
    id: "strategy",
    icon: Compass,
    label: "Strategy",
    caption: "Positioning & planning",
    detail: "Specialty positioning, audience mapping & monthly roadmap",
    accent: "green",
    progressWidth: "w-4/5",
    targetId: "services",
  },
  {
    id: "content",
    icon: Clapperboard,
    label: "Content",
    caption: "Scripts & production",
    detail: "Clinically reviewed medical scripts, filming & post-production",
    accent: "teal",
    progressWidth: "w-3/4",
    targetId: "services",
  },
  {
    id: "management",
    icon: Activity,
    label: "Management",
    caption: "Publishing & insights",
    detail: "Consistent multi-platform scheduling & monthly performance review",
    accent: "green",
    progressWidth: "w-5/6",
    targetId: "services",
  },
];

function PillarCard({
  item,
  isActive,
  onSelect,
}: {
  item: PillarItem;
  isActive: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const isGreen = item.accent === "green";

  const iconClasses = isGreen
    ? "bg-svc-green-healthcare/20 text-svc-green-healthcare ring-1 ring-svc-green-healthcare/35 group-hover:bg-svc-green-healthcare group-hover:text-white"
    : "bg-svc-teal-blue/20 text-svc-green-healthcare ring-1 ring-svc-teal-blue/35 group-hover:bg-svc-teal-blue group-hover:text-white";

  const barClasses = isGreen
    ? "bg-gradient-to-r from-svc-green-healthcare to-brand-olive-light"
    : "bg-gradient-to-r from-svc-teal-blue to-cyan-300";

  const dotClasses = isGreen
    ? "bg-svc-green-healthcare shadow-[0_0_12px_rgba(0,109,119,0.85)]"
    : "bg-svc-teal-blue shadow-[0_0_12px_rgba(14,165,233,0.85)]";

  return (
    <div className="relative flex items-center gap-3.5 sm:gap-4">
      {/* Left Vertical Rail Node (Matches Reference Mockup) */}
      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className={`flex h-4 w-4 items-center justify-center rounded-full border border-white/25 bg-[#071D30] transition-transform duration-300 ${
            isActive ? "scale-125 border-white/60" : ""
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${dotClasses}`} />
        </span>
      </div>

      {/* Interactive Glass Card */}
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isActive}
        className={`group relative flex-1 cursor-pointer overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-md transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 focus-visible:ring-offset-svc-navy sm:p-4.5 ${
          isActive
            ? "-translate-y-0.5 border-svc-green-healthcare/55 bg-white/[0.13] shadow-[0_18px_40px_rgba(2,6,23,0.45),0_0_24px_rgba(0,109,119,0.16)]"
            : "border-white/15 bg-white/[0.07] shadow-[0_14px_32px_rgba(2,6,23,0.32)] hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.11]"
        }`}
      >
        {/* Top Specular Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${iconClasses}`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.9} />
            </span>

            <div className="min-w-0">
              <p className="text-[15px] font-bold tracking-[-0.01em] text-white">
                {item.label}
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-white/65">
                {item.caption}
              </p>
            </div>
          </div>

          <ArrowRight
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 transition-all duration-300 ${
              isActive
                ? "translate-x-0.5 text-svc-green-healthcare"
                : "text-white/40 group-hover:translate-x-1 group-hover:text-white"
            }`}
          />
        </div>

        {/* Animated Progress Indicator Bar */}
        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${barClasses} ${
              isActive ? "w-full" : item.progressWidth
            }`}
          />
        </div>

        {/* Expandable Micro-Detail when Selected */}
        {isActive && (
          <p className="mt-2.5 border-t border-white/10 pt-2 text-[11.5px] leading-relaxed text-brand-olive-light/90">
            {item.detail}
          </p>
        )}
      </button>
    </div>
  );
}

export function ServiceHero() {
  const [activePillar, setActivePillar] = useState<string>("strategy");

  const handleExploreServices = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const servicesEl = document.getElementById("services");
    if (servicesEl) {
      e.preventDefault();
      servicesEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="hero"
      aria-labelledby="service-hero-heading"
      className="relative isolate overflow-hidden bg-gradient-to-br from-[#071D30] via-svc-navy to-[#071D30] text-white"
    >
      {/* Ambient Brand Glows */}
      <Glow className="-left-[10%] -top-[16%] h-[420px] w-[420px] bg-svc-green-healthcare/18 sm:h-[540px] sm:w-[540px]" />
      <Glow className="-bottom-[20%] -right-[12%] h-[460px] w-[460px] bg-svc-teal-blue/16 sm:h-[580px] sm:w-[580px]" />
      <Glow className="left-[54%] top-[38%] h-[280px] w-[280px] bg-svc-green-healthcare/12" />

      {/* Subtle Architectural Grid Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:26px_26px] opacity-35"
      />

      <Container className="relative z-10 py-12 sm:py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 xl:gap-16">
          {/* LEFT COLUMN: HEADLINE, COPY, ACTIONS & TRUST INDICATORS */}
          <div className="min-w-0">
            <ScrollReveal staggerDelay={0}>
              <span className="inline-flex items-center gap-2 rounded-full border border-svc-green-healthcare/30 bg-[#E8EDDA] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#006D77] shadow-sm">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-svc-green-healthcare"
                />
                Doctor-focused digital presence
              </span>
            </ScrollReveal>

            <ScrollReveal className="mt-6" staggerDelay={80}>
              <h1
                id="service-hero-heading"
                className="text-[clamp(2.35rem,5.4vw,3.95rem)] font-extrabold leading-[1.07] tracking-[-0.04em] text-white"
              >
                Build a stronger, more structured{" "}
                <span className="text-svc-green-healthcare">
                  digital presence.
                </span>
              </h1>
            </ScrollReveal>

            <ScrollReveal
              className="mt-5 max-w-[550px] text-[15.5px] leading-[1.68] text-white/80 sm:text-[17px]"
              staggerDelay={160}
            >
              From personal brand positioning and medical scripting to
              production, publishing and performance support, Talkreach helps
              doctors build a consistent, credible digital identity — without
              adding to clinical workload.
            </ScrollReveal>

            {/* Primary & Secondary Buttons */}
            <ScrollReveal
              className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center"
              staggerDelay={240}
            >
              <Link
                href="/contact#enquiry"
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-svc-green-healthcare px-7 py-3.5 text-[14.5px] font-bold text-white shadow-[0_14px_30px_rgba(0,109,119,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#00565E] hover:shadow-[0_18px_36px_rgba(0,109,119,0.42)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-4 focus-visible:ring-offset-svc-navy sm:w-auto sm:text-[15px]"
              >
                <span>Request a Free Profile Review</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#services"
                onClick={handleExploreServices}
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-6 py-3.5 text-[14.5px] font-semibold text-white backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-4 focus-visible:ring-offset-svc-navy sm:w-auto sm:text-[15px]"
              >
                <span>Explore Our Services</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-white/75 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                />
              </Link>
            </ScrollReveal>

            {/* Bottom Trust Micro-Strip */}
            <ScrollReveal
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-[12.5px] font-medium text-white/65"
              staggerDelay={320}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
                Strategy first
              </span>
              <span
                aria-hidden="true"
                className="hidden h-1 w-1 rounded-full bg-white/30 sm:inline-block"
              />
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
                Clinical review built in
              </span>
              <span
                aria-hidden="true"
                className="hidden h-1 w-1 rounded-full bg-white/30 sm:inline-block"
              />
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
                No guaranteed outcomes
              </span>
            </ScrollReveal>
          </div>

          {/* RIGHT COLUMN: INTERACTIVE TALKREACH SYSTEM GLASS PANEL */}
          <ScrollReveal
            staggerDelay={180}
            className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
          >
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.05] p-5 shadow-[0_24px_60px_rgba(2,6,23,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] backdrop-blur-xl sm:p-7">
              {/* Top Specular Edge Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-svc-green-healthcare/70 to-transparent"
              />

              {/* Subtle Radial Center Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_55%,rgba(0,109,119,0.16),transparent_62%)]"
              />

              {/* Connected Vertical Rail + Hub + 3 Pillar Cards */}
              <div className="relative z-10">
                {/* Vertical Connecting Line Behind Left Rail Nodes */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-6 bottom-6 left-[15px] w-px bg-gradient-to-b from-svc-green-healthcare/60 via-svc-teal-blue/60 to-svc-green-healthcare/60"
                />

                <div className="space-y-3.5">
                  {/* Card 1: Strategy */}
                  <PillarCard
                    item={PILLARS[0]}
                    isActive={activePillar === PILLARS[0].id}
                    onSelect={() => setActivePillar(PILLARS[0].id)}
                  />

                  {/* Card 2: Content */}
                  <PillarCard
                    item={PILLARS[1]}
                    isActive={activePillar === PILLARS[1].id}
                    onSelect={() => setActivePillar(PILLARS[1].id)}
                  />

                  {/* Central Talkreach Hub Node (Matches Desktop & Mobile Mockup) */}
                  <div className="relative flex items-center gap-4 py-1">
                    <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center">
                      <span className="h-3.5 w-3.5 rounded-full border-2 border-svc-green-healthcare bg-svc-navy shadow-[0_0_14px_rgba(0,109,119,0.75)]" />
                    </div>

                    <div className="flex flex-1 items-center gap-3.5 rounded-2xl border border-svc-green-healthcare/30 bg-gradient-to-r from-[#0B2942]/85 to-[#00565E]/85 px-4 py-3 shadow-[0_12px_28px_rgba(2,6,23,0.35)] backdrop-blur-md">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-svc-green-healthcare/45 bg-svc-green-healthcare/15 text-white shadow-[0_0_24px_rgba(0,109,119,0.3)]">
                        <Network
                          aria-hidden="true"
                          className="h-5 w-5 text-brand-olive-light"
                          strokeWidth={1.8}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-olive-light">
                          Talkreach Engine
                        </p>
                        <p className="mt-0.5 text-[12.5px] font-medium text-white/80">
                          Unified workflow connecting strategy, content &amp;
                          growth
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Management */}
                  <PillarCard
                    item={PILLARS[2]}
                    isActive={activePillar === PILLARS[2].id}
                    onSelect={() => setActivePillar(PILLARS[2].id)}
                  />
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </Container>
    </section>
  );
}