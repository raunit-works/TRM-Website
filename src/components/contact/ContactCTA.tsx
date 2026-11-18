"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ArrowRight, CalendarCheck, Sparkles } from "lucide-react";
import { ctaContent } from "@/data/contact";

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

export function ContactCTA() {
  const { ref, isVisible } = useInView(0.15);

  const handleSmartScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (!href.startsWith("#")) return;
    const target = document.getElementById(href.slice(1));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstInput = target.querySelector<HTMLInputElement>(
        "input, select, textarea"
      );
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 400);
      }
    }
  };

  return (
    <section
      id="cta"
      ref={ref}
      className="relative isolate overflow-hidden bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div
          className={`relative isolate overflow-hidden rounded-[28px] border border-[#0D4A26] bg-gradient-to-br from-[#075C25] via-[#0B532B] to-[#0B2239] px-6 py-11 text-center shadow-[0_24px_56px_-14px_rgba(7,92,37,0.32)] transition-all duration-700 ease-out sm:px-10 sm:py-14 lg:px-16 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          {/* Top Subtle Luminous Rim */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent"
          />

          {/* Subtle Ambient Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-64 w-72 rounded-full bg-emerald-300/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-64 rounded-full bg-teal-300/15 blur-3xl"
          />

          {/* Subtle Architectural Grid Pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-35"
          />

          {/* Centered Content Stack */}
          <div className="relative z-10 mx-auto max-w-[640px]">
            {/* Eyebrow Badge */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-[#052919]/75 px-3.5 py-1.5 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-100">
                Ready to Start?
              </span>
            </div>

            {/* Heading */}
            <h2 className="text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-white">
              {ctaContent.heading}
            </h2>

            {/* Supporting Copy */}
            <p className="mx-auto mt-3.5 max-w-[520px] text-[15px] leading-[1.6] text-[#E2F2EC] sm:text-[16px]">
              {ctaContent.description}
            </p>

            {/* Primary Button + Secondary Text Action */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3.5">
              <Link
                href={ctaContent.buttonHref}
                onClick={(e) => handleSmartScroll(e, ctaContent.buttonHref)}
                className="group inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-7 py-3.5 text-[14.5px] font-bold text-[#075C25] shadow-[0_12px_28px_-6px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#EAF7EF] hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#075C25] sm:w-auto sm:min-w-[230px]"
              >
                <span>{ctaContent.buttonText}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={2.2}
                />
              </Link>

              <a
                href="#consultation"
                onClick={(e) => handleSmartScroll(e, "#consultation")}
                className="group inline-flex items-center gap-1.5 py-1 text-[13.5px] font-semibold text-emerald-100/90 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:rounded-md"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-emerald-300" />
                <span>Schedule Online Call</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}