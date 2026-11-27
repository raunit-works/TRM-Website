import React from "react";
import Link from "next/link";
import {
  UserRound,
  ShieldCheck,
  Clock,
  Check,
  ArrowRight,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { differenceContent } from "@/data/processPage";

const benefitIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  "Doctor-Centric": UserRound,
  "Careful Review": ShieldCheck,
  "Long-Term Development": Clock,
};

const benefitMeta: Record<
  string,
  { step: string; highlights: string[] }
> = {
  "Doctor-Centric": {
    step: "01 · Alignment",
    highlights: [
      "Short review calls at agreed times",
      "Tailored to your specialty and goals",
    ],
  },
  "Careful Review": {
    step: "02 · Governance",
    highlights: [
      "Evidence-aware, respectful tone",
      "Content shared for doctor approval",
    ],
  },
  "Long-Term Development": {
    step: "03 · Growth",
    highlights: [
      "Insights from available metrics",
      "Refinement based on what we learn",
    ],
  },
};

export function ProcessDifference() {
  return (
    <section
      id="process-difference"
      className="relative overflow-hidden bg-gradient-to-b from-slate-50/70 via-white to-white py-16 sm:py-20 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-1/2 h-[22rem] w-[42rem] -translate-x-1/2 rounded-full bg-brand-olive-background/80 blur-3xl" />
        <div className="absolute top-1/2 right-0 h-72 w-72 rounded-full bg-teal-light/50 blur-3xl" />
      </div>

      <Container className="relative">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-olive-light/70 bg-mint px-3.5 py-1.5">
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
            Clear milestones, careful review and practical improvements — built
            around the time and priorities of busy doctors.
          </p>
        </div>

        <div className="relative mt-12 sm:mt-16 lg:mt-20">
          <div
            aria-hidden="true"
            className="absolute top-14 left-16 right-16 hidden h-px bg-gradient-to-r from-transparent via-brand-olive-light to-transparent lg:block"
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
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-line-border bg-white p-7 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-olive-light/90 hover:shadow-xl sm:p-9 ${
                    isLastOddCard ? "md:col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-navy to-teal opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div>
                    <div className="mb-7 flex items-center justify-between">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-brand-olive-light/70 bg-mint text-teal transition-all duration-300 group-hover:border-navy group-hover:bg-navy group-hover:text-white">
                        <Icon className="h-6 w-6 shrink-0" />
                      </div>

                      <span className="inline-flex items-center rounded-full border border-line-border bg-slate-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#596B75] transition-colors group-hover:border-brand-olive-light group-hover:bg-mint group-hover:text-navy">
                        {meta.step}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold leading-[1.25] tracking-[-0.01em] text-navy transition-colors group-hover:text-teal">
                      {benefit.label}
                    </h3>

                    <p className="mt-3 text-[15px] leading-relaxed text-body-text">
                      {benefit.description}
                    </p>
                  </div>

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

        <div
          id="review-cta"
          className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl border border-brand-olive-light/80 bg-mint/70 p-6 sm:mt-16 sm:p-8 lg:flex-row lg:px-10"
        >
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left lg:items-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-olive-light/80 bg-white text-teal shadow-xs">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy sm:text-lg">
                Want to see how this applies to your practice?
              </h3>
              <p className="mt-0.5 text-sm text-body-text">
                Request a free profile review conversation focused on your
                current presence and priorities.
              </p>
            </div>
          </div>

          <div className="w-full shrink-0 sm:w-auto">
            <Link
              href="/contact?requestType=consultation&source=process_page#enquiry"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-navy px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:opacity-95 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 sm:w-auto"
            >
              <span>Request a Free Profile Review</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
