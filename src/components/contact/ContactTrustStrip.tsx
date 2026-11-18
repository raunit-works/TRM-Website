"use client";

import React, { useEffect, useRef, useState } from "react";
import { Container } from "@/components/ui/Container";
import { trustIndicatorsContent } from "@/data/contact";
import {
  ShieldCheck,
  Calendar,
  UserRound,
  Target,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const trustIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  confidential: ShieldCheck,
  flexible: Calendar,
  "doctor-focused": UserRound,
  "strategy-first": Target,
};

const trustMeta: Record<
  string,
  { badge: string; targetId: string; ariaAction: string }
> = {
  confidential: {
    badge: "STRICT PRIVACY",
    targetId: "enquiry",
    ariaAction: "View confidential enquiry form",
  },
  flexible: {
    badge: "EASY BOOKING",
    targetId: "consultation",
    ariaAction: "Jump to flexible consultation scheduling",
  },
  "doctor-focused": {
    badge: "EXPERT ADVISORS",
    targetId: "contact-methods",
    ariaAction: "Connect directly with our doctor-focused team",
  },
  "strategy-first": {
    badge: "DATA-DRIVEN",
    targetId: "contact-hero",
    ariaAction: "Schedule a strategy-first discovery call",
  },
};

function useInView(threshold = 0.12) {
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

export function ContactTrustStrip() {
  const { ref, isVisible } = useInView(0.12);

  const handleCardAction = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstInput = target.querySelector<HTMLInputElement>(
        "input, select, textarea"
      );
      if (firstInput && (targetId === "enquiry" || targetId === "contact-hero")) {
        setTimeout(() => firstInput.focus(), 400);
      }
    }
  };

  const staggerDelays = [
    "delay-0",
    "delay-100",
    "delay-200",
    "delay-300",
  ];

  return (
    <section
      id="trust"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        {/* Centered Section Header */}
        <div
          className={`mx-auto mb-8 max-w-[580px] text-center transition-all duration-700 ease-out sm:mb-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
          }`}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#087B24]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
              Why Choose Us
            </span>
          </div>

          <h2 className="text-[clamp(1.75rem,3.2vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
            Our Practice Standards
          </h2>

          <p className="mx-auto mt-3 max-w-[490px] text-[15px] leading-[1.58] text-[#526173]">
            Your practice information is handled with discretion, clarity, and
            dedicated clinical communication care.
          </p>
        </div>

        {/* 4-Card Responsive Standards Grid */}
        <div className="relative mx-auto max-w-6xl">
          {/* Subtle Horizontal Connector Line Across Cards on Desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[92px] right-12 left-12 hidden h-px border-t border-dashed border-[#DFEAE6] lg:block"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {trustIndicatorsContent.items.map((item, index) => {
              const Icon = trustIcons[item.id] || ShieldCheck;
              const meta = trustMeta[item.id] || {
                badge: "PRACTICE STANDARD",
                targetId: "enquiry",
                ariaAction: `Explore ${item.label}`,
              };

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCardAction(meta.targetId)}
                  aria-label={meta.ariaAction}
                  className={`group relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#DFEAE6] bg-white p-5 text-left shadow-[0_10px_30px_rgba(11,49,66,0.04)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[#087B24]/40 hover:shadow-[0_18px_40px_rgba(11,49,66,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C5B] focus-visible:ring-offset-2 sm:p-6 ${
                    staggerDelays[index % staggerDelays.length]
                  } ${
                    isVisible
                      ? "translate-y-0 opacity-100"
                      : "translate-y-6 opacity-0"
                  }`}
                >
                  {/* Top Dark Teal-to-Emerald Accent Bar */}
                  <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#0B2239] via-[#005C5B] to-[#087B24] opacity-85 transition-opacity duration-300 group-hover:opacity-100" />

                  <div className="w-full">
                    {/* Top Row: Badge (Desktop centered/top, Mobile top-right) + Icon */}
                    <div className="mb-4 flex items-center justify-between gap-2 sm:flex-col sm:items-start">
                      <span className="order-2 inline-flex items-center rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#087B24] transition-colors duration-300 group-hover:bg-[#086A22] group-hover:text-white sm:order-1 sm:self-center">
                        {meta.badge}
                      </span>

                      <div className="order-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#DFEAE6] bg-[#EAF7EF] text-[#087B24] transition-all duration-300 group-hover:scale-105 group-hover:border-[#086A22] group-hover:bg-[#086A22] group-hover:text-white sm:order-2 sm:mt-3">
                        <Icon className="h-5 w-5 shrink-0" />
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-extrabold leading-[1.25] tracking-[-0.015em] text-[#0B2239] transition-colors duration-200 group-hover:text-[#086A22]">
                        {item.label}
                      </h3>

                      <p className="mt-2 text-[13.5px] leading-[1.52] text-[#526173]">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Interactive Arrow Indicator */}
                  <div className="mt-5 flex w-full items-center justify-end border-t border-slate-100/80 pt-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#526173] transition-all duration-200 group-hover:translate-x-1 group-hover:bg-[#EAF7EF] group-hover:text-[#087B24]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}