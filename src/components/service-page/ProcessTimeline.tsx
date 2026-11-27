"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Film,
  Layers,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { processSteps, type ProcessStep } from "@/data/servicePage";

const stepIcons: Record<string, LucideIcon> = {
  Search,
  Layers,
  Calendar,
  Film,
  ShieldCheck,
  Send,
  BarChart3,
};

function StepNode({
  step,
  isGate,
  isActive,
  onClick,
}: {
  step: ProcessStep;
  isGate: boolean;
  isActive: boolean;
  onClick: () => void;
}) {
  const formattedStep = String(step.step).padStart(2, "0");

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${formattedStep} ${step.title}`}
      aria-pressed={isActive}
      className={[
        "relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 bg-white transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 sm:h-11 sm:w-11",
        isGate
          ? "border-svc-green-healthcare bg-[#F5F7F2] text-svc-green-healthcare shadow-[0_0_0_5px_rgba(0,109,119,0.14)]"
          : isActive
          ? "scale-110 border-svc-teal-blue bg-svc-teal-blue text-white shadow-[0_6px_18px_rgba(14,165,233,0.28)]"
          : "border-[#DCE5E1] text-[#0B2942] hover:scale-105 hover:border-svc-green-healthcare hover:text-svc-green-healthcare",
      ].join(" ")}
    >
      <span className="text-[12.5px] font-extrabold leading-none sm:text-[13px]">
        {formattedStep}
      </span>
      {isGate ? (
        <ShieldCheck
          aria-hidden="true"
          className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-white text-svc-green-healthcare"
          strokeWidth={2.2}
        />
      ) : null}
    </button>
  );
}

function StepCard({
  step,
  isGate,
  isActive,
  onSelect,
  align = "left",
}: {
  step: ProcessStep;
  isGate: boolean;
  isActive: boolean;
  onSelect: () => void;
  align?: "left" | "right";
}) {
  const Icon = stepIcons[step.icon] ?? Layers;
  const formattedStep = String(step.step).padStart(2, "0");
  const isRightAligned = align === "right";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      className={[
        "group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-[22px] border p-5 text-left transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 sm:p-6",
        isGate
          ? "border-svc-green-healthcare/45 bg-gradient-to-br from-[#F5F7F2] via-[#F5F7F2] to-white shadow-[0_14px_34px_rgba(0,109,119,0.12)] hover:-translate-y-1 hover:border-svc-green-healthcare"
          : isActive
          ? "-translate-y-1 border-svc-teal-blue/45 bg-white shadow-[0_16px_38px_rgba(11,41,66,0.09)] ring-2 ring-svc-teal-blue/15"
          : "border-[#DCE5E1] bg-white shadow-[0_8px_24px_rgba(11,41,66,0.04)] hover:-translate-y-1 hover:border-svc-green-healthcare/35 hover:shadow-[0_16px_36px_rgba(11,41,66,0.075)]",
        isRightAligned ? "lg:text-right" : "",
      ].join(" ")}
    >
      {/* Top Accent Rim */}
      <div
        aria-hidden="true"
        className={[
          "absolute inset-x-0 top-0 h-1 transition-opacity duration-300",
          isGate
            ? "bg-gradient-to-r from-svc-green-healthcare via-brand-olive-light to-svc-teal-blue opacity-100"
            : "bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare opacity-80 group-hover:opacity-100",
        ].join(" ")}
      />

      {/* Giant Background Watermark Number (Matches Reference Mockup) */}
      <span
        aria-hidden="true"
        className={[
          "pointer-events-none absolute top-3 select-none text-[46px] font-extrabold leading-none tracking-[-0.06em] transition-colors duration-300 sm:text-[56px]",
          isGate
            ? "text-svc-green-healthcare/15"
            : "text-svc-navy/[0.06] group-hover:text-svc-green-healthcare/12",
          isRightAligned ? "right-4 lg:right-auto lg:left-5" : "right-4 sm:right-5",
        ].join(" ")}
      >
        {formattedStep}
      </span>

      {/* Top Pill Badge */}
      <div
        className={[
          "relative z-10 flex items-center gap-2",
          isRightAligned ? "lg:justify-end" : "",
        ].join(" ")}
      >
        <span
          className={[
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] transition-colors duration-200",
            isGate
              ? "border-svc-green-healthcare/30 bg-white text-svc-green-healthcare shadow-2xs"
              : "border-[#DCE5E1] bg-[#F5F7F2]/85 text-[#0B2942] group-hover:border-svc-green-healthcare/30 group-hover:bg-[#F5F7F2]",
          ].join(" ")}
        >
          <Icon
            aria-hidden="true"
            className={`h-3.5 w-3.5 ${
              isGate ? "text-svc-green-healthcare" : "text-svc-green-healthcare"
            }`}
            strokeWidth={2}
          />
          <span>
            {isGate ? "Clinical Verification Gate" : `Step ${formattedStep}`}
          </span>
        </span>
      </div>

      {/* Step Title */}
      <h3
        className={[
          "relative z-10 mt-3.5 text-[17px] font-extrabold leading-[1.25] tracking-[-0.02em] transition-colors duration-200 sm:text-[18.5px]",
          isGate
            ? "text-[#006D77]"
            : "text-svc-navy group-hover:text-[#006D77]",
        ].join(" ")}
      >
        {step.title}
      </h3>

      {/* Step Description */}
      <p
        className={[
          "relative z-10 mt-2 max-w-[44ch] text-[13.5px] leading-[1.6] text-svc-navy/70 sm:text-[14.5px]",
          isRightAligned ? "lg:ml-auto" : "",
        ].join(" ")}
      >
        {step.description}
      </p>

      {/* Subtle Bottom Indicator */}
      <div
        className={[
          "relative z-10 mt-3 flex items-center gap-1 text-[12px] font-semibold transition-opacity duration-200",
          isRightAligned ? "lg:justify-end" : "",
          isGate
            ? "text-svc-green-healthcare opacity-100"
            : "text-svc-green-healthcare opacity-100",
        ].join(" ")}
      >
        <span>{isGate ? "Mandatory doctor sign-off" : "Structured milestone"}</span>
        <ArrowRight
          aria-hidden="true"
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </div>
    </button>
  );
}

export function ProcessTimeline() {
  const [activeStepId, setActiveStepId] = useState<string>(
    processSteps[4]?.id ?? processSteps[0]?.id ?? ""
  );

  return (
    <section
      id="how-it-works"
      aria-labelledby="process-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Section Header */}
        <div className="mb-10 flex flex-col items-center gap-4 text-center sm:mb-12 lg:flex-row lg:items-end lg:justify-between lg:text-left">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                How we work
              </p>
            </div>

            <h2
              id="process-heading"
              className="max-w-[18ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
            >
              A clear seven-step process
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <div className="inline-flex items-center gap-2 rounded-full border border-svc-green-healthcare/25 bg-[#F5F7F2]/75 px-4 py-2 text-[12px] font-semibold text-[#0B2942] shadow-2xs">
              <ShieldCheck
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-svc-green-healthcare"
                strokeWidth={2.1}
              />
              <span>Doctor approval is mandatory before publication</span>
            </div>
          </ScrollReveal>
        </div>

        {/* Desktop: Alternating Center Dashed Timeline */}
        <div className="relative mx-auto hidden max-w-5xl lg:block">
          {/* Vertical Dashed Connector Line */}
          <div
            aria-hidden="true"
            className="absolute top-6 bottom-6 left-1/2 w-px -translate-x-1/2 border-l-2 border-dashed border-[#006D77]/30"
          />

          <div className="space-y-4">
            {processSteps.map((step, index) => {
              const isGate = index === 4;
              const isLeft = index % 2 === 0;
              const isActive = activeStepId === step.id;

              return (
                <ScrollReveal
                  key={step.id}
                  className="relative"
                  staggerDelay={60 + index * 55}
                >
                  <div className="grid grid-cols-[1fr_76px_1fr] items-center">
                    {/* Left Column Slot */}
                    <div className={isLeft ? "pr-4" : ""}>
                      {isLeft && (
                        <StepCard
                          step={step}
                          isGate={isGate}
                          isActive={isActive}
                          onSelect={() => setActiveStepId(step.id)}
                          align="right"
                        />
                      )}
                    </div>

                    {/* Center Step Node */}
                    <div className="relative z-10 flex justify-center">
                      <StepNode
                        step={step}
                        isGate={isGate}
                        isActive={isActive}
                        onClick={() => setActiveStepId(step.id)}
                      />
                    </div>

                    {/* Right Column Slot */}
                    <div className={!isLeft ? "pl-4" : ""}>
                      {!isLeft && (
                        <StepCard
                          step={step}
                          isGate={isGate}
                          isActive={isActive}
                          onSelect={() => setActiveStepId(step.id)}
                          align="left"
                        />
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet: Left-Rail Vertical Dashed Timeline */}
        <div className="relative lg:hidden">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-[19px] w-px border-l-2 border-dashed border-[#006D77]/30 sm:left-[21px]"
          />

          <div className="space-y-4">
            {processSteps.map((step, index) => {
              const isGate = index === 4;
              const isActive = activeStepId === step.id;

              return (
                <ScrollReveal
                  key={step.id}
                  className="relative flex items-start gap-3.5 sm:gap-4"
                  staggerDelay={50 + index * 45}
                >
                  <div className="relative z-10 mt-2 shrink-0">
                    <StepNode
                      step={step}
                      isGate={isGate}
                      isActive={isActive}
                      onClick={() => setActiveStepId(step.id)}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <StepCard
                      step={step}
                      isGate={isGate}
                      isActive={isActive}
                      onSelect={() => setActiveStepId(step.id)}
                    />
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>

        {/* Bottom Action Strip */}
        <ScrollReveal
          staggerDelay={200}
          className="mt-10 flex justify-center sm:mt-12"
        >
          <Link
            href="/contact#enquiry"
            className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#006D77] px-6 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(0,109,119,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#00565E] hover:shadow-[0_14px_26px_-6px_rgba(0,109,119,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77] focus-visible:ring-offset-2 sm:w-auto"
          >
            <span>Request a Free Profile Review</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </ScrollReveal>
      </Container>
    </section>
  );
}