"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  MessageCircleQuestion,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { serviceFaqs } from "@/data/servicePage";

export function ServiceFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const instanceId = useId();

  return (
    <section
      id="faqs"
      aria-labelledby="faqs-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        <div className="grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 xl:gap-16">
          {/* LEFT STICKY COLUMN: EYEBROW, HEADING, SUPPORT PILL & DIRECT CONTACT CTA */}
          <div className="lg:sticky lg:top-28">
            <ScrollReveal staggerDelay={40}>
              <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
                <Sparkles
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-svc-green-healthcare"
                />
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                  Questions
                </p>
              </div>

              <h2
                id="faqs-heading"
                className="max-w-[14ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
              >
                Frequently asked{" "}
                <span className="text-[#006D77]">questions</span>
              </h2>

              <p className="mt-4 max-w-[38ch] text-[15px] leading-[1.68] text-svc-navy/70 sm:text-[16px]">
                Straight answers about how we work with doctors and clinic
                owners.
              </p>

              {/* Support / Clinical Governance Badge */}
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-2 text-[12px] font-bold text-[#0B2942] shadow-2xs">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#006D77]"
                  strokeWidth={2.1}
                />
                <span>Dedicated Support · Doctor-First Workflow</span>
              </div>

              {/* Direct Question CTA Card (Desktop & Tablet) */}
              <div className="mt-7 hidden rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2]/85 p-5 sm:block">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F7F2] text-[#006D77]">
                    <MessageCircleQuestion
                      aria-hidden="true"
                      className="h-5 w-5"
                      strokeWidth={2}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-svc-navy">
                      Have a specific question about your practice?
                    </p>
                    <p className="mt-1 text-[13px] leading-[1.55] text-svc-navy/70">
                      Speak directly with our team to discuss specialty goals,
                      timelines, or onboarding.
                    </p>
                    <Link
                      href="/contact#enquiry"
                      className="group mt-3.5 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#006D77] transition-colors hover:text-[#00565E]"
                    >
                      <span>Ask Our Team</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* RIGHT COLUMN: ACCORDION LIST */}
          <div className="space-y-3 sm:space-y-3.5">
            {serviceFaqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const questionId = `${instanceId}-question-${index}`;
              const answerId = `${instanceId}-answer-${index}`;

              return (
                <ScrollReveal key={faq.id} staggerDelay={60 + index * 40}>
                  <article
                    className={[
                      "group relative overflow-hidden rounded-2xl border bg-white transition-all duration-300",
                      isOpen
                        ? "border-svc-green-healthcare/45 shadow-[0_14px_34px_rgba(11,41,66,0.07)]"
                        : "border-[#DCE5E1] shadow-[0_4px_16px_rgba(15,23,42,0.025)] hover:border-svc-green-healthcare/30 hover:shadow-[0_8px_24px_rgba(11,41,66,0.05)]",
                    ].join(" ")}
                  >
                    {/* Top Emerald Accent Bar on Open / Hover */}
                    <div
                      aria-hidden="true"
                      className={[
                        "absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare transition-opacity duration-300",
                        isOpen
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-75",
                      ].join(" ")}
                    />

                    <h3>
                      <button
                        type="button"
                        id={questionId}
                        aria-expanded={isOpen}
                        aria-controls={answerId}
                        onClick={() => setOpenIndex(isOpen ? null : index)}
                        className={[
                          "flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left outline-none transition-colors duration-200 sm:min-h-[66px] sm:px-6",
                          "text-[14.5px] font-bold leading-[1.4] text-svc-navy sm:text-[15.5px]",
                          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-svc-green-healthcare",
                          isOpen
                            ? "bg-[#F5F7F2]/55 text-[#006D77]"
                            : "bg-white hover:bg-[#F5F7F2]",
                        ].join(" ")}
                      >
                        <span className="pr-2">{faq.question}</span>
                        <span
                          className={[
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                            isOpen
                              ? "border-[#006D77] bg-[#006D77] text-white"
                              : "border-[#DCE5E1] bg-[#F5F7F2] text-svc-green-healthcare group-hover:border-svc-green-healthcare/40 group-hover:bg-[#F5F7F2]",
                          ].join(" ")}
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={[
                              "h-4 w-4 transition-transform duration-300",
                              isOpen ? "rotate-180" : "",
                            ].join(" ")}
                            strokeWidth={2.3}
                          />
                        </span>
                      </button>
                    </h3>

                    <div
                      id={answerId}
                      role="region"
                      aria-labelledby={questionId}
                      className={[
                        "grid transition-all duration-300 ease-out",
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0",
                      ].join(" ")}
                    >
                      <div className="overflow-hidden">
                        <div className="border-t border-[#DCE5E1]/60 bg-[#F5F7F2] px-5 pb-5 pt-3.5 sm:px-6">
                          <p className="text-[13.5px] leading-[1.68] text-svc-navy/75 sm:text-[14.5px]">
                            {faq.answer}
                            <CheckCircle2
                              aria-hidden="true"
                              className="ml-1.5 inline-block h-3.5 w-3.5 -translate-y-0.5 text-svc-green-healthcare"
                            />
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}

            {/* Mobile-Only Direct Question CTA */}
            <div className="pt-2 sm:hidden">
              <Link
                href="/contact#enquiry"
                className="group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#006D77] px-5 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(0,109,119,0.4)] transition-all duration-200 hover:bg-[#00565E]"
              >
                <span>Have a Question? Ask Our Team</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}