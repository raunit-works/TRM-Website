"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { siteConfig } from "@/data/site";
import { Container } from "@/components/ui/Container";

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}

export function AboutCTA() {
  const reviewHref = siteConfig.cta.reviewHref;
  const { ref, isVisible } = useInView(0.15);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-white py-10 sm:py-12 lg:py-16"
    >
      <Container>
        <div
          className={`relative overflow-hidden rounded-[28px] border border-[#143B34] bg-gradient-to-br from-[#0B2234] via-[#0E2E2B] to-[#083B22] px-6 py-10 shadow-[0_24px_60px_-15px_rgba(11,34,52,0.28)] transition-all duration-700 ease-out sm:px-10 sm:py-12 lg:px-14 lg:py-14 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          {/* Top Emerald Accent Highlight */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-80"
          />

          {/* Subtle Radial Ambient Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl"
          />

          {/* Subtle Medical Grid Pattern Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:24px_24px] opacity-40"
          />

          {/* Responsive 2-Column Content Grid */}
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.35fr_0.85fr] lg:gap-12">
            {/* Left Column: Headline, Description, CTAs & Trust Signals */}
            <div className="text-center lg:text-left">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-950/60 px-3.5 py-1.5 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-200">
                  Start Your Strategy Conversation
                </span>
              </div>

              <h2 className="text-[clamp(1.75rem,3.2vw,2.65rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-white">
                Let&apos;s Build Your Digital Presence,{" "}
                <span className="text-emerald-300">Together.</span>
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.6] text-slate-200/90 sm:text-[16px] lg:mx-0">
                Start with a clear conversation about your goals, current
                digital presence, and the support you need—tailored to your
                clinical schedule.
              </p>

              {/* Primary + Secondary Action Buttons */}
              <div className="mt-7 flex flex-col items-center justify-center gap-3.5 sm:flex-row lg:justify-start">
                <Link
                  href={reviewHref}
                  className="group inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[#10B981] px-6 py-3.5 text-[14.5px] font-bold text-[#052016] shadow-[0_10px_25px_-5px_rgba(16,185,129,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-300 hover:shadow-[0_14px_30px_-5px_rgba(16,185,129,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B2234] sm:w-auto"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" />
                  <span>Request a Profile Review</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/process"
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-[14px] font-semibold text-white backdrop-blur-xs transition-all duration-200 hover:border-white/40 hover:bg-white/10 sm:w-auto"
                >
                  <span>See How We Work</span>
                </Link>
              </div>

              {/* Trust Micro-Badges */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs font-medium text-slate-300 lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Complimentary 1-on-1 Audit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  100% Ethics &amp; Compliance First
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Zero Long-Term Lock-In
                </span>
              </div>
            </div>

            {/* Right Column: Doctor Profile Audit Preview Card */}
            <div className="mx-auto w-full max-w-md lg:max-w-none">
              <div className="group relative rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md transition-all duration-300 hover:border-emerald-300/35 hover:bg-white/[0.1] sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-300/30">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        What You Receive
                      </p>
                      <p className="text-sm font-bold text-white">
                        Practice Presence Blueprint
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                    Free Audit
                  </span>
                </div>

                <ul className="mt-4 space-y-3 text-[13.5px] text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] font-bold text-emerald-300">
                      1
                    </span>
                    <span>
                      Profile positioning &amp; patient trust gap analysis across
                      your active channels
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] font-bold text-emerald-300">
                      2
                    </span>
                    <span>
                      Specialty-specific content pillars designed around ethical
                      medical communication
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] font-bold text-emerald-300">
                      3
                    </span>
                    <span>
                      Low-time-commitment execution roadmap tailored to your
                      clinic schedule
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}