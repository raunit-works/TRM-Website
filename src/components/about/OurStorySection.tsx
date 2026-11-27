"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Sparkles, CheckCircle2, Layers3 } from "lucide-react";
import { storyMissionContent } from "@/data/about";
import { Container } from "@/components/ui/Container";

interface PanelContent {
  title: string;
  heading?: string;
  text: string;
  badge?: string;
  metricValue?: string;
  metricLabel?: string;
}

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

function StoryFeatureCard({
  content,
  isVisible,
}: {
  content: PanelContent;
  isVisible: boolean;
}) {
  return (
    <article
      className={`group relative flex h-full min-h-[360px] flex-col justify-between overflow-hidden rounded-[24px] border border-slate-200/90 bg-gradient-to-br from-[#F5F7F2] via-white to-[#F5F7F2]/70 p-7 shadow-[0_10px_30px_rgba(11,41,66,0.04)] transition-all duration-700 ease-out hover:-translate-y-1 hover:border-[#006D77]/30 hover:shadow-[0_20px_44px_rgba(11,41,66,0.08)] sm:p-9 lg:min-h-[430px] ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Top Green Hover Accent Line */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#006D77] via-brand-olive to-brand-teal opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {/* Right-Side Doctor Visual Backdrop with Soft Left Fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[52%] overflow-hidden sm:block"
      >
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#E8EDDA_0%,#798C35_52%,#E8EDDA_100%)] transition-transform duration-700 ease-out group-hover:scale-105" />
        <div className="absolute inset-0 flex items-center justify-center text-[#006D77]/45">
          <Layers3 aria-hidden="true" className="h-28 w-28" strokeWidth={1.1} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#F5F7F2] via-[#F5F7F2]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/70 via-transparent to-transparent" />
      </div>

      {/* Left Content Column */}
      <div className="relative z-10 max-w-full sm:max-w-[62%]">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-olive-light/80 bg-[#F5F7F2] px-3 py-1">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#006D77]" />
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0B2942]">
            {content.title}
          </p>
        </div>

        <h2 className="text-[clamp(1.6rem,2.6vw,2.15rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0B2942]">
          {content.heading || "To Bridge the Time Gap for Busy Doctors"}
        </h2>

        <p className="mt-4 text-[15px] leading-[1.6] text-[#596B75] sm:text-[15.5px]">
          {content.text}
        </p>
      </div>

      {/* Bottom Interactive Strip */}
      <div className="relative z-10 mt-8 flex items-center justify-between border-t border-slate-200/70 pt-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-semibold text-[#0B2942] shadow-2xs backdrop-blur-xs">
          <Sparkles className="h-3.5 w-3.5 text-[#006D77]" />
          {content.badge || "Healthcare-First Agency"}
        </span>

        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F7F2] text-[#006D77] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#006D77] group-hover:text-white">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}

function SecondaryBentoCard({
  content,
  showMetric = false,
  delayClass = "delay-150",
  isVisible,
}: {
  content: PanelContent;
  showMetric?: boolean;
  delayClass?: string;
  isVisible: boolean;
}) {
  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-slate-200/90 bg-white p-6 shadow-[0_8px_24px_rgba(11,41,66,0.04)] transition-all duration-700 ease-out hover:-translate-y-1 hover:border-[#006D77]/35 hover:shadow-[0_18px_38px_rgba(11,41,66,0.07)] sm:p-7 ${delayClass} ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Top Green Accent Line */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#006D77] to-brand-olive-light opacity-75 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0B2942]">
            {content.title}
          </p>

          {content.heading && (
            <h3 className="mt-2 text-[19px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[#0B2942] transition-colors group-hover:text-[#006D77] sm:text-[20px]">
              {content.heading}
            </h3>
          )}
        </div>

        {showMetric && (
          <div className="shrink-0 rounded-2xl border border-brand-olive-light/80 bg-[#F5F7F2] px-3.5 py-2 text-center transition-transform duration-300 group-hover:scale-105">
            <p className="text-[13px] font-extrabold leading-tight tracking-tight text-[#006D77] sm:text-[14px]">
              {content.metricValue || "Free"}
            </p>
            <p className="mt-1 text-[10px] font-semibold leading-tight text-[#0B2942]">
              {content.metricLabel || "Profile review"}
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 text-[14.5px] leading-[1.58] text-[#596B75]">
        {content.text}
      </p>

      {/* Subtle Bottom Action Row */}
      <div className="mt-4 flex items-center justify-between pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006D77]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Built for clinical credibility</span>
        </span>

        <ArrowRight className="h-4 w-4 text-slate-400 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#006D77]" />
      </div>
    </article>
  );
}

export function OurStorySection() {
  const { ref, isVisible } = useInView(0.12);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-white py-8 sm:py-10 lg:py-12"
    >
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-7">
          {/* Left Large Story Feature Card */}
          <StoryFeatureCard
            content={storyMissionContent.story}
            isVisible={isVisible}
          />

          {/* Right Stacked Mission & Why We Exist Cards */}
          <div className="grid gap-6">
            <SecondaryBentoCard
              content={storyMissionContent.mission}
              showMetric
              delayClass="delay-150"
              isVisible={isVisible}
            />
            <SecondaryBentoCard
              content={storyMissionContent.whyExist}
              delayClass="delay-300"
              isVisible={isVisible}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}