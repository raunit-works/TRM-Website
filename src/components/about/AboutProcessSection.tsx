"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Map,
  PenTool,
  Rocket,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { processSteps } from "@/data/process";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const stepPhases = [
  "STEP 1 · DISCOVERY",
  "STEP 2 · PLANNING",
  "STEP 3 · REVIEW",
  "STEP 4 · LAUNCH",
  "STEP 5 · OPTIMISATION",
];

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

function getStepIcon(index: number) {
  switch (index) {
    case 0:
      return <Search className="h-4 w-4 text-[#006D77]" strokeWidth={2} />;
    case 1:
      return ;
    case 2:
      return <PenTool className="h-4 w-4 text-[#006D77]" strokeWidth={2} />;
    case 3:
      return <Rocket className="h-4 w-4 text-[#006D77]" strokeWidth={2} />;
    default:
      return <TrendingUp className="h-4 w-4 text-[#006D77]" strokeWidth={2} />;
  }
}

function TimelineCard({
  step,
  title,
  description,
  index,
  isVisible,
}: {
  step: string;
  title: string;
  description: string;
  index: number;
  isVisible: boolean;
}) {
  const isLeftOnDesktop = index % 2 === 0;
  const formattedStep = step.padStart(2, "0");
  const phaseLabel =
    stepPhases[index] || `STEP ${index + 1} · EXECUTION`;

  const delayClasses = [
    "delay-0",
    "delay-100",
    "delay-200",
    "delay-300",
    "delay-400",
  ];

  const cardBody = (
    <article className="group relative rounded-[20px] border border-slate-200/90 bg-white p-5 shadow-[0_8px_24px_rgba(11,41,66,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#006D77]/35 hover:shadow-[0_16px_34px_rgba(11,41,66,0.08)] sm:p-6">
      {/* Top Green Hover Accent */}
      <div className="absolute inset-x-6 top-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#0B2942] to-[#006D77] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[16px] font-bold leading-[1.25] tracking-[-0.015em] text-[#0B2942] transition-colors duration-200 group-hover:text-[#006D77] sm:text-[17px]">
          <span className="font-extrabold text-[#0B2942]">{formattedStep}</span>
          <span className="mx-1.5 text-brand-olive-dark">·</span>
          {title}
        </h3>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-olive-light/70 bg-[#F5F7F2]/80 transition-transform duration-300 group-hover:scale-110">
          {getStepIcon(index)}
        </span>
      </div>

      <p className="mt-2 text-[13.5px] leading-[1.55] text-[#596B75] sm:text-[14px]">
        {description}
      </p>

      <div className="mt-3.5">
        <span className="inline-flex items-center rounded-full border border-brand-olive-light/80 bg-[#F5F7F2] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0B2942]">
          {phaseLabel}
        </span>
      </div>
    </article>
  );

  return (
    <div
      className={`relative transition-all duration-700 ease-out ${
        delayClasses[index % delayClasses.length]
      } ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Mobile / Tablet Layout (< lg): Left Node Rail + Card */}
      <div className="flex items-start gap-4 lg:hidden">
        <div className="relative z-10 mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B2942] text-[12px] font-extrabold text-white shadow-sm ring-4 ring-white">
          {formattedStep}
        </div>
        <div className="min-w-0 flex-1">{cardBody}</div>
      </div>

      {/* Desktop Layout (lg+): Alternating 3-Column Timeline */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_72px_1fr] lg:items-center">
        {/* Left Slot */}
        <div className={isLeftOnDesktop ? "pr-4" : ""}>
          {isLeftOnDesktop && cardBody}
        </div>

        {/* Center Node */}
        <div className="relative z-10 flex justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B2942] text-[13px] font-extrabold text-white shadow-[0_6px_16px_rgba(11,41,66,0.22)] ring-[6px] ring-white transition-transform duration-300 hover:scale-110 hover:bg-[#006D77]">
            {formattedStep}
          </span>
        </div>

        {/* Right Slot */}
        <div className={!isLeftOnDesktop ? "pl-4" : ""}>
          {!isLeftOnDesktop && cardBody}
        </div>
      </div>
    </div>
  );
}

export function AboutProcessSection() {
  const { ref, isVisible } = useInView(0.1);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-8 sm:py-10 lg:py-12"
    >
      <Container>
        <div
          className={`mb-8 transition-all duration-700 ease-out sm:mb-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <SectionHeading
            eyebrow="How we work"
            heading="A proven process for doctor practices"
            align="center"
          />
        </div>

        {/* Timeline Wrapper */}
        <div className="relative mx-auto max-w-5xl">
          {/* Mobile Vertical Dashed Line */}
          <div
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-5 w-px border-l-2 border-dashed border-[#006D77]/35 lg:hidden"
          />

          {/* Desktop Center Vertical Dashed Line */}
          <div
            aria-hidden="true"
            className="absolute top-6 bottom-6 left-1/2 hidden w-px -translate-x-1/2 border-l-2 border-dashed border-[#006D77]/35 lg:block"
          />

          <div className="space-y-5 lg:space-y-3">
            {processSteps.map((step, index) => (
              <TimelineCard
                key={step.id}
                step={step.step}
                title={step.title}
                description={step.description}
                index={index}
                isVisible={isVisible}
              />
            ))}
          </div>
        </div>

        {/* Bottom CTA Button */}
        <div
          className={`mt-10 text-center transition-all duration-700 delay-300 ease-out sm:mt-12 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <Link
            href="/process"
            className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#006D77]/25 bg-[#F5F7F2]/80 px-6 py-3 text-[14px] font-semibold text-[#006D77] transition-all duration-200 hover:border-[#006D77] hover:bg-[#006D77] hover:text-white hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77] focus-visible:ring-offset-2"
          >
            <span>Explore Our Complete Process</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </Container>
    </section>
  );
}