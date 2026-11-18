"use client";

import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Users, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";

const trustPillars = [
  {
    id: "systematic",
    icon: ShieldCheck,
    title: "Professional & Systematic",
    subtitle: "HIPAA-mindful, ethical clinical positioning",
  },
  {
    id: "collaborative",
    icon: Users,
    title: "Collaborative & Transparent",
    subtitle: "Clear milestones with zero guesswork",
  },
];

export function ProcessHero() {
  return (
    <section
      id="process-hero"
      className="relative overflow-hidden bg-gradient-to-b from-[#F4FBF8] via-white to-white py-12 sm:py-16 lg:py-24"
    >
      {/* Subtle Decorative Ambient Glows */}
      <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-mint/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-teal/10 blur-3xl" />

      <Container className="relative z-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-16">
          {/* Left Column: Editorial Copy & Trust Pillars */}
          <div className="flex flex-col items-start text-left lg:col-span-6">
            {/* Eyebrow Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-mint/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-teal">
              <Sparkles className="h-3.5 w-3.5" />
              <span>OUR PROCESS</span>
            </div>

            {/* Headline */}
            <h1 className="mt-5 text-[clamp(2.15rem,4.2vw,3.35rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-navy">
              A Clear, Collaborative Process{" "}
              <span className="text-teal">Built for Doctors.</span>
            </h1>

            {/* Description */}
            <p className="mt-5 max-w-[540px] text-[15px] sm:text-[16px] leading-[1.65] text-body-text">
              From understanding your goals to creating a consistent,
              professional digital presence, every step is designed around your
              practice and your patients.
            </p>

            {/* Trust Pillars Grid (Responsive 1-col on tiny screens, 2-col on sm+) */}
            <div className="mt-7 grid w-full max-w-[540px] grid-cols-1 gap-3.5 sm:grid-cols-2">
              {trustPillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.id}
                    className="flex items-start gap-3 rounded-2xl border border-line-border bg-white/90 p-3.5 shadow-sm transition-all duration-200 hover:border-teal/30 hover:shadow-soft"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-teal">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-bold leading-snug text-navy">
                        {pillar.title}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-normal text-body-text/80">
                        {pillar.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#14532D] px-6 py-3.5 text-[14px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0F4223] hover:shadow-md active:scale-[0.99]"
              >
                <span>Request a Profile Review</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href="#five-step-process"
                className="inline-flex items-center justify-center rounded-full border border-line-border bg-white px-6 py-3.5 text-[14px] font-semibold text-navy transition-colors duration-200 hover:border-teal/40 hover:bg-mint/30"
              >
                Explore the 5 Steps
              </a>
            </div>
          </div>

          {/* Right Column: Visual Media Card + Floating Clinical Badge */}
          <div className="relative lg:col-span-6">
            {/* Soft Backplate Frame */}
            <div className="relative mx-auto max-w-[580px] lg:max-w-none">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] sm:rounded-[28px] border border-line-border bg-mint/40 shadow-soft">
                <Image
                  src="/images/doctor-clinical-workspace.jpg"
                  alt="Doctor in a modern clinical workspace"
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 580px"
                  className="object-cover object-center transition-transform duration-500 hover:scale-[1.02]"
                />
                {/* Subtle bottom gradient for badge legibility */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy/25 to-transparent" />
              </div>

              {/* Floating Glassmorphism Card (Scales smoothly on mobile & desktop) */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line-border bg-white/95 p-4 shadow-soft backdrop-blur-md sm:absolute sm:-bottom-6 sm:left-6 sm:right-6 sm:mt-0 lg:left-5 lg:right-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-teal">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[13px] sm:text-[14px] font-bold text-navy">
                      Doctor-Approved Workflow
                    </p>
                    <p className="text-[12px] text-body-text">
                      Minimal time commitment · 100% editorial sign-off
                    </p>
                  </div>
                </div>

                <span className="hidden shrink-0 rounded-full bg-mint px-3 py-1 text-[11px] font-bold text-teal sm:inline-block">
                  5-Step System
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}