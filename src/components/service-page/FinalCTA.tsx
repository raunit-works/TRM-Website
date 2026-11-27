"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function FinalCTA() {
  return (
    <section
      id="final-cta"
      aria-labelledby="final-cta-heading"
      className="relative isolate overflow-hidden bg-gradient-to-br from-[#071D30] via-svc-navy to-[#071D30] py-14 text-white sm:py-16 lg:py-20"
    >
      {/* Top Luminous Brand Rim */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-svc-green-healthcare/60 to-transparent"
      />

      {/* Ambient Emerald & Teal Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-20 h-[380px] w-[380px] rounded-full bg-svc-green-healthcare/16 blur-[95px] sm:h-[460px] sm:w-[460px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-28 h-[380px] w-[380px] rounded-full bg-svc-teal-blue/16 blur-[95px] sm:h-[460px] sm:w-[460px]"
      />

      {/* Subtle Architectural Dot Matrix */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:26px_26px] opacity-35"
      />

      {/* Subtle Clinical ECG / Pulse Line Backdrop (Matches Desktop Mockup) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-28 w-full -translate-y-1/2 text-svc-green-healthcare/[0.11] lg:block"
      >
        <path
          d="M0 90 H210 L232 52 L254 134 L276 34 L298 118 L316 90 H884 L906 58 L928 128 L950 40 L972 114 L990 90 H1200"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <Container className="relative z-10">
        <ScrollReveal
          className="mx-auto max-w-[740px] text-center"
          staggerDelay={40}
        >
          {/* Clinical Review Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-svc-green-healthcare/30 bg-svc-green-healthcare/12 px-4 py-1.5 backdrop-blur-xs">
            <ShieldCheck
              aria-hidden="true"
              className="h-3.5 w-3.5 text-svc-green-healthcare"
              strokeWidth={2.2}
            />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-olive-light">
              Clinical review built in
            </span>
          </div>

          {/* Main Heading with Green Highlight */}
          <h2
            id="final-cta-heading"
            className="mt-5 text-[clamp(2rem,4.6vw,3.35rem)] font-extrabold leading-[1.09] tracking-[-0.04em] text-white"
          >
            Let’s build a more structured digital presence for{" "}
            <span className="text-svc-green-healthcare">your practice.</span>
          </h2>

          {/* Supporting Copy */}
          <p className="mx-auto mt-4 max-w-[54ch] text-[15px] leading-[1.68] text-white/75 sm:text-[16.5px]">
            Discuss your goals, current digital presence and the support your
            practice needs. We will outline a practical next step — no pressure
            and no guaranteed outcomes.
          </p>

          {/* Primary & Secondary Action Buttons */}
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center">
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
              href="/contact"
              className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-7 py-3.5 text-[14.5px] font-semibold text-white backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-4 focus-visible:ring-offset-svc-navy sm:w-auto sm:text-[15px]"
            >
              <span>Contact Talkreach</span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-white/75 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
              />
            </Link>
          </div>

          {/* Subtle Reassurance Micro-Indicators */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[12px] font-medium text-white/60 sm:text-[12.5px]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
              Complimentary practice audit
            </span>
            <span
              aria-hidden="true"
              className="hidden h-1 w-1 rounded-full bg-white/30 sm:inline-block"
            />
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
              Doctor sign-off before publishing
            </span>
            <span
              aria-hidden="true"
              className="hidden h-1 w-1 rounded-full bg-white/30 sm:inline-block"
            />
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-svc-green-healthcare" />
              Zero long-term lock-in
            </span>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}