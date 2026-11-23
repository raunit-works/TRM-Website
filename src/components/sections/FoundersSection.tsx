"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { founders } from "@/data/founders";
import { siteConfig } from "@/data/site";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FounderCard } from "@/components/ui/FounderCard";
import { ArrowRight, Users, Sparkles } from "lucide-react";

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

export function FoundersSection() {
  const { ref, isVisible } = useInView(0.12);
  const reviewHref = siteConfig.cta.reviewHref || "/contact";

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!reviewHref.startsWith("#")) return;
    const target = document.getElementById(reviewHref.slice(1));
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
      id="about"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 sm:py-14 lg:py-16"
    >
      <Container>
        {/* Centered Header */}
        <div
          className={`transition-all duration-700 ease-out ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
          }`}
        >
          <SectionHeading
            eyebrow="Meet the founders"
            heading="The People Behind Talkreach Media."
            description="Meet the people responsible for planning, producing and managing your professional content."
            align="center"
          />
        </div>

        {/* 2-Column Responsive Founders Grid */}
        <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-6 sm:mt-10 md:grid-cols-2 lg:gap-8">
          {founders.map((founder, index) => (
            <div
              key={founder.id}
              style={{ transitionDelay: `${index * 130 + 140}ms` }}
              className={`group relative flex h-full flex-col rounded-[26px] transition-all duration-500 ease-out hover:-translate-y-1.5 ${
                isVisible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
            >
              {/* Subtle top emerald hover bar over FounderCard */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 z-20 h-1 rounded-full bg-gradient-to-r from-[#0B2239] via-[#087B24] to-emerald-400 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <FounderCard founder={founder} />
            </div>
          ))}
        </div>

        {/* Bottom Collaborative Team Callout Card */}
        <div
          className={`mx-auto mt-10 max-w-5xl transition-all duration-700 delay-300 ease-out sm:mt-12 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div className="group relative overflow-hidden rounded-[26px] border border-[#DFEAE6] bg-gradient-to-br from-[#F7FBF9] via-white to-[#EAF7EF]/60 px-6 py-8 shadow-[0_12px_36px_rgba(11,49,66,0.05)] transition-all duration-300 hover:border-[#087B24]/35 hover:shadow-[0_18px_44px_rgba(11,49,66,0.08)] sm:px-9 sm:py-9">
            {/* Top Brand Rim */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B2239] via-[#005C5B] to-[#087B24]"
            />

            <div className="flex flex-col items-center text-center">
              <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#087B24] shadow-2xs">
                <Users className="h-3.5 w-3.5" />
                <span>Founder-Led Execution</span>
              </div>

              <p className="text-[clamp(1.35rem,2.6vw,1.85rem)] font-extrabold leading-[1.2] tracking-[-0.03em] text-[#0B2239]">
                &ldquo;A Collaborative Team, Focused on Doctors.&rdquo;
              </p>

              <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-[1.6] text-[#526173] sm:text-[16px]">
                We work closely with doctors to shape a better digital presence
                through thoughtful planning, content oversight and practical
                execution.
              </p>

              {/* Working Action Links */}
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href={reviewHref}
                  onClick={handleCtaClick}
                  className="group/btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#086A22] px-6 py-2.5 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_14px_26px_-6px_rgba(8,106,34,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto"
                >
                  <Sparkles className="h-4 w-4 text-emerald-200" />
                  <span>Work With Our Founders</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                </Link>

                <Link
                  href="/about"
                  className="group/link inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-full border border-[#DFEAE6] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#172C34] transition-all duration-200 hover:border-[#087B24]/40 hover:bg-[#EAF7EF]/70 hover:text-[#087B24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto"
                >
                  <span>Our Story &amp; Principles</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}