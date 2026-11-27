"use client";

import React from "react";
import Link from "next/link";
import { contactHeroContent } from "@/data/contact.ts";
import { siteConfig } from "@/data/site.ts";
import { Container } from "@/components/ui/Container";
import {
  Target,
  UserRound,
  ArrowRight,
  CalendarCheck,
  Sparkles,
  ShieldCheck,
  Mail,
  MessageCircle,
} from "lucide-react";

const benefitIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  "Doctor-Focused Approach": UserRound,
  "Strategy-Led Execution": Target,
  "Clear Next Steps": ArrowRight,
};

function HighlightedHeading({ children }: { children: React.ReactNode }) {
  const text = typeof children === "string" ? children : "";
  const parts = text.split(contactHeroContent.highlighted);
  if (parts.length <= 1) return <span>{children}</span>;
  return (
    <span>
      {parts[0]}
      <span className="text-[#006D77]">{contactHeroContent.highlighted}</span>
      {parts[1]}
    </span>
  );
}

const STEPS = [
  { title: "Select your service", detail: "One place for the full package or a focused need." },
  { title: "Choose a call, optionally", detail: "International timezone support; UTC is authoritative." },
  { title: "Share your details", detail: "A short, structured brief instead of scattered messages." },
  { title: "Review once", detail: "One submission with a reference you can quote later." },
] as const;

export function ContactHero() {
  return (
    <section
      id="contact-hero"
      className="relative isolate overflow-hidden bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-x-12 xl:gap-x-16">
          <div className="min-w-0 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#006D77]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0B2942]">
                {contactHeroContent.eyebrow}
              </p>
            </div>

            <h1 className="max-w-[540px] text-[clamp(2rem,4vw,2.85rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0B2942]">
              <HighlightedHeading>
                {contactHeroContent.heading}
              </HighlightedHeading>
            </h1>

            <p className="mt-5 max-w-[510px] text-[15px] leading-[1.6] text-[#596B75] sm:text-[16px]">
              {contactHeroContent.description}
            </p>

            <ul className="mt-7 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              {contactHeroContent.benefits.map((benefit, index) => {
                const Icon = benefitIcons[benefit.label] || UserRound;
                return (
                  <li
                    key={benefit.label}
                    style={{ transitionDelay: `${index * 90 + 150}ms` }}
                    className="group inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#006D77]/35 hover:bg-[#F5F7F2]/80 hover:shadow-xs"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#006D77] shadow-2xs transition-colors duration-200 group-hover:bg-[#006D77] group-hover:text-white">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#0B2942]">
                      {benefit.label}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row lg:justify-start">
              <Link
                href="#enquiry"
                className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#006D77] px-7 py-3.5 text-[14.5px] font-bold text-white shadow-[0_12px_26px_-6px_rgba(0,109,119,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#00565E] hover:shadow-[0_16px_32px_-6px_rgba(0,109,119,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77] focus-visible:ring-offset-2 sm:w-auto"
              >
                <CalendarCheck className="h-4 w-4 shrink-0 text-brand-olive-light" />
                <span>Request a Free Profile Review</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px] lg:mx-0 lg:ml-auto">
            <div className="relative rounded-[28px] border border-[#DCE5E1] bg-gradient-to-br from-[#F5F7F2]/85 via-[#F5F7F2] to-white p-4 shadow-[0_20px_50px_-15px_rgba(7,29,48,0.08)] sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[28px] bg-[radial-gradient(#006D77_1px,transparent_1px)] [background-size:20px_20px] opacity-[0.06]"
              />

              <div className="relative z-20 mb-3 flex justify-end sm:absolute sm:-top-3.5 sm:right-5 sm:mb-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#0B2942] shadow-[0_6px_18px_rgba(7,29,48,0.07)] transition-transform duration-300 hover:-translate-y-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#006D77]" />
                  <span>Doctor-centric standard</span>
                </span>
              </div>

              <div className="relative z-10 rounded-[22px] border border-slate-200/80 bg-white/95 p-6 shadow-[0_12px_32px_rgba(7,29,48,0.06)] backdrop-blur-xs sm:p-7">
                <div className="text-center">
                  <h2 className="text-[22px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B2942] sm:text-[24px]">
                    One form.
                    <span className="block text-[#006D77]">Clear next steps.</span>
                  </h2>
                  <p className="mx-auto mt-2 max-w-[330px] text-[13px] leading-[1.5] text-[#596B75]">
                    Built around a doctor&apos;s schedule, with honest status and no duplicate forms.
                  </p>
                </div>

                <ol className="mt-5 grid gap-2.5">
                  {STEPS.map((step, index) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-3 rounded-xl border border-[#DCE5E1] bg-[#F5F7F2]/60 px-3.5 py-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#006D77] text-[12px] font-extrabold text-white">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-bold text-[#0B2942]">
                          {step.title}
                        </span>
                        <span className="mt-0.5 block text-[12px] leading-[1.5] text-[#596B75]">
                          {step.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>

                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-2.5 text-[12px] leading-[1.5] text-[#596B75]"
                >
                  <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
                  Online submission opens only after the owner enables and verifies secure persistence. Direct contact remains available now.
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={siteConfig.contact.phoneHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-white px-3 py-1.5 text-[12px] font-bold text-[#0B2942] transition-colors hover:border-[#006D77]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
                    Call
                  </a>
                  <a
                    href={siteConfig.contact.whatsappHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-white px-3 py-1.5 text-[12px] font-bold text-[#0B2942] transition-colors hover:border-[#006D77]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
                    WhatsApp
                  </a>
                  <a
                    href={siteConfig.contact.emailHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-white px-3 py-1.5 text-[12px] font-bold text-[#0B2942] transition-colors hover:border-[#006D77]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
                    Email
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
