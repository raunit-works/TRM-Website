"use client";

import React, { useState } from "react";
import {
  UserRound,
  ShieldCheck,
  Clock,
  Check,
  ArrowRight,
  X,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { differenceContent } from "@/data/processPage";

const benefitIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  "Doctor-Centric": UserRound,
  "Quality & Compliance": ShieldCheck,
  "Long-Term Development": Clock,
};

const benefitMeta: Record<
  string,
  { step: string; highlights: string[] }
> = {
  "Doctor-Centric": {
    step: "01 · Alignment",
    highlights: [
      "Low-friction onboarding & async approvals",
      "Tailored to your specialty & patient goals",
    ],
  },
  "Quality & Compliance": {
    step: "02 · Governance",
    highlights: [
      "Evidence-aware, dignified medical tone",
      "Strict adherence to healthcare guidelines",
    ],
  },
  "Long-Term Development": {
    step: "03 · Growth",
    highlights: [
      "Monthly analytics & patient engagement insights",
      "Compounding credibility over vanity metrics",
    ],
  },
};

export function ProcessDifference() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleOpenModal = () => {
    setIsSubmitted(false);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <section
      id="process-difference"
      className="relative overflow-hidden bg-gradient-to-b from-slate-50/70 via-white to-white py-16 sm:py-20 lg:py-28"
    >
      {/* Subtle Decorative Background Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-1/2 h-[22rem] w-[42rem] -translate-x-1/2 rounded-full bg-emerald-50/80 blur-3xl" />
        <div className="absolute top-1/2 right-0 h-72 w-72 rounded-full bg-teal-50/50 blur-3xl" />
      </div>

      <Container className="relative">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-mint px-3.5 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-navy">
              THE TALKREACH MEDIA DIFFERENCE
            </p>
          </div>

          <h2 className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-navy">
            A Process Designed Around{" "}
            <span className="text-teal">Your Practice.</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-body-text sm:text-lg">
            Built specifically for busy physicians and clinical leaders—combining
            minimal time commitment, strict medical communication standards, and
            sustainable patient trust.
          </p>
        </div>

        {/* 3-Card Responsive Grid */}
        <div className="relative mt-12 sm:mt-16 lg:mt-20">
          {/* Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="absolute top-14 left-16 right-16 hidden h-px bg-gradient-to-r from-transparent via-emerald-200 to-transparent lg:block"
          />

          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {differenceContent.benefits.map((benefit, index) => {
              const Icon = benefitIcons[benefit.label] || UserRound;
              const meta = benefitMeta[benefit.label] || {
                step: `0${index + 1} · Pillar`,
                highlights: [],
              };
              const isLastOddCard =
                differenceContent.benefits.length === 3 && index === 2;

              return (
                <article
                  key={benefit.id}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-line-border bg-white p-7 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300/90 hover:shadow-xl sm:p-9 ${
                    isLastOddCard ? "md:col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  {/* Top Hover Accent Bar */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-navy to-teal opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div>
                    {/* Top Row: Icon + Step Badge */}
                    <div className="mb-7 flex items-center justify-between">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/70 bg-mint text-teal transition-all duration-300 group-hover:border-navy group-hover:bg-navy group-hover:text-white">
                        <Icon className="h-6 w-6 shrink-0" />
                      </div>

                      <span className="inline-flex items-center rounded-full border border-line-border bg-slate-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 transition-colors group-hover:border-emerald-200 group-hover:bg-mint group-hover:text-navy">
                        {meta.step}
                      </span>
                    </div>

                    {/* Title & Description (from differenceContent) */}
                    <h3 className="text-xl font-bold leading-[1.25] tracking-[-0.01em] text-navy transition-colors group-hover:text-teal">
                      {benefit.label}
                    </h3>

                    <p className="mt-3 text-[15px] leading-relaxed text-body-text">
                      {benefit.description}
                    </p>
                  </div>

                  {/* Key Highlights */}
                  {meta.highlights.length > 0 && (
                    <div className="mt-7 border-t border-slate-100 pt-6">
                      <ul className="space-y-2.5 text-sm text-body-text">
                        {meta.highlights.map((item) => (
                          <li key={item} className="flex items-center gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint text-teal">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom Trust & Profile Review CTA Strip */}
        <div
          id="review-cta"
          className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl border border-emerald-200/80 bg-mint/70 p-6 sm:mt-16 sm:p-8 lg:flex-row lg:px-10"
        >
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left lg:items-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/80 bg-white text-teal shadow-xs">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy sm:text-lg">
                Want to see how this applies to your practice?
              </h3>
              <p className="mt-0.5 text-sm text-body-text">
                Get a complimentary, no-obligation digital presence &amp; profile
                audit tailored to your medical specialty.
              </p>
            </div>
          </div>

          <div className="w-full shrink-0 sm:w-auto">
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-navy px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:opacity-95 hover:shadow-md sm:w-auto"
            >
              <span>Schedule Your Profile Review</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Container>

      {/* Interactive Profile Review Modal */}
      {isModalOpen && (
        <div
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close modal"
              className="absolute top-5 right-5 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            {!isSubmitted ? (
              <>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy">
                  Complimentary Audit
                </div>
                <h3 className="text-xl font-bold text-navy">
                  Request a Profile Review
                </h3>
                <p className="mt-1 text-sm text-body-text">
                  Share your details and our healthcare strategy team will
                  prepare a custom review.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Doctor / Practice Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Dr. Arjun Mehta"
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Specialty
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Cardiology, Dermatology, Orthopedics"
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="doctor@clinicname.com"
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-full bg-navy py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                  >
                    Submit Request
                  </button>
                </form>
              </>
            ) : (
              <div className="py-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-mint text-teal">
                  <Check className="h-6 w-6 stroke-[2.5]" />
                </div>
                <h4 className="text-lg font-bold text-navy">
                  Request Received
                </h4>
                <p className="mt-1 text-sm text-body-text">
                  Thank you! We will review your practice profile and reach out
                  within 1 business day.
                </p>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="mt-5 rounded-full bg-slate-100 px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}