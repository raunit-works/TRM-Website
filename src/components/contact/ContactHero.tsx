"use client";

import React, { useEffect, useRef, useState } from "react";
import { contactHeroContent } from "@/data/contact";
import { Container } from "@/components/ui/Container";
import {
  Target,
  UserRound,
  ArrowRight,
  CalendarCheck,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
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
      <span className="text-[#087B24]">{contactHeroContent.highlighted}</span>
      {parts[1]}
    </span>
  );
}

export function ContactHero() {
  const [isVisible, setIsVisible] = useState(false);
  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(timer);
  }, []);

  const handlePrimaryCtaClick = () => {
    if (formCardRef.current) {
      formCardRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 350);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!fullName.trim() || !specialty || !email.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 450);
  };

  const handleResetForm = () => {
    setFullName("");
    setSpecialty("");
    setEmail("");
    setIsSubmitted(false);
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 100);
  };

  return (
    <section
      id="contact-hero"
      className="relative isolate overflow-hidden bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-x-12 xl:gap-x-16">
          {/* LEFT COLUMN: COPY, BENEFIT PILLS & PRIMARY CTA */}
          <div
            className={`min-w-0 flex flex-col items-center text-center transition-all duration-700 ease-out lg:items-start lg:text-left ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-5 opacity-0"
            }`}
          >
            {/* Eyebrow Pill */}
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#087B24]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
                {contactHeroContent.eyebrow}
              </p>
            </div>

            {/* Main Headline */}
            <h1 className="max-w-[540px] text-[clamp(2rem,4vw,2.85rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0B2239]">
              <HighlightedHeading>
                {contactHeroContent.heading}
              </HighlightedHeading>
            </h1>

            {/* Description */}
            <p className="mt-5 max-w-[510px] text-[15px] leading-[1.6] text-[#526173] sm:text-[16px]">
              {contactHeroContent.description}
            </p>

            {/* Benefit Indicators (Pill Chips) */}
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              {contactHeroContent.benefits.map((benefit, index) => {
                const Icon = benefitIcons[benefit.label] || UserRound;
                return (
                  <li
                    key={benefit.label}
                    style={{ transitionDelay: `${index * 90 + 150}ms` }}
                    className={`group inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#F7FBF9] px-3.5 py-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#087B24]/35 hover:bg-[#EAF7EF]/80 hover:shadow-xs ${
                      isVisible
                        ? "translate-y-0 opacity-100"
                        : "translate-y-3 opacity-0"
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#087B24] shadow-2xs transition-colors duration-200 group-hover:bg-[#087B24] group-hover:text-white">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#172C34]">
                      {benefit.label}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Working Primary CTA Button */}
            <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row lg:justify-start">
              <button
                type="button"
                onClick={handlePrimaryCtaClick}
                className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#086A22] px-7 py-3.5 text-[14.5px] font-bold text-white shadow-[0_12px_26px_-6px_rgba(8,106,34,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_16px_32px_-6px_rgba(8,106,34,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto"
              >
                <CalendarCheck className="h-4 w-4 shrink-0 text-emerald-200" />
                <span>Request a Profile Review</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: INTERACTIVE DISCOVERY CALL CARD + FLOATING BADGES */}
          <div
            ref={formCardRef}
            className={`relative mx-auto w-full max-w-[500px] transition-all duration-700 delay-150 ease-out lg:mx-0 lg:ml-auto ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            {/* Outer Framed Backdrop Container */}
            <div className="relative rounded-[28px] border border-[#DFEAE6] bg-gradient-to-br from-[#EAF7EF]/85 via-[#F5FBF8] to-white p-4 shadow-[0_20px_50px_-15px_rgba(11,34,57,0.08)] sm:p-6">
              {/* Subtle Medical Grid Texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[28px] bg-[radial-gradient(#087B24_1px,transparent_1px)] [background-size:20px_20px] opacity-[0.06]"
              />

              {/* Floating Top-Right Trust Badge */}
              <div className="relative z-20 mb-3 flex justify-end sm:absolute sm:-top-3.5 sm:right-5 sm:mb-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFEAE6] bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#14313B] shadow-[0_6px_18px_rgba(11,34,57,0.07)] transition-transform duration-300 hover:-translate-y-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#087B24]" />
                  <span>Doctor-centric standard</span>
                </span>
              </div>

              {/* Inner Glass/White Form Card */}
              <div className="relative z-10 rounded-[22px] border border-slate-200/80 bg-white/95 p-6 shadow-[0_12px_32px_rgba(11,34,57,0.06)] backdrop-blur-xs sm:p-7">
                {!isSubmitted ? (
                  <>
                    <div className="text-center">
                      <h2 className="text-[22px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B2239] sm:text-[24px]">
                        Schedule Your
                        <span className="block text-[#005C5B]">
                          Discovery Call
                        </span>
                      </h2>
                      <p className="mx-auto mt-2 max-w-[320px] text-[13px] leading-[1.5] text-[#526173]">
                        Share your practice details for a tailored profile audit
                        and clear content roadmap.
                      </p>
                    </div>

                    <form
                      onSubmit={handleFormSubmit}
                      className="mt-5 space-y-3.5"
                    >
                      <div>
                        <label
                          htmlFor="contact-hero-name"
                          className="sr-only"
                        >
                          Your Full Name
                        </label>
                        <input
                          ref={nameInputRef}
                          id="contact-hero-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your Full Name (e.g., Dr. Rohan Sharma)"
                          className="w-full rounded-xl border border-[#DFEAE6] bg-[#F9FCFA] px-4 py-3 text-[13.5px] text-[#0B2239] placeholder-[#6B7C8C] transition-all duration-200 focus:border-[#087B24] focus:bg-white focus:ring-3 focus:ring-[#087B24]/15 focus:outline-none"
                        />
                      </div>

                      <div className="relative">
                        <label
                          htmlFor="contact-hero-specialty"
                          className="sr-only"
                        >
                          Practice Specialty / Role
                        </label>
                        <select
                          id="contact-hero-specialty"
                          required
                          value={specialty}
                          onChange={(e) => setSpecialty(e.target.value)}
                          className={`w-full appearance-none rounded-xl border border-[#DFEAE6] bg-[#F9FCFA] px-4 py-3 pr-10 text-[13.5px] transition-all duration-200 focus:border-[#087B24] focus:bg-white focus:ring-3 focus:ring-[#087B24]/15 focus:outline-none ${
                            specialty ? "text-[#0B2239]" : "text-[#6B7C8C]"
                          }`}
                        >
                          <option value="" disabled>
                            Practice Specialty / Role
                          </option>
                          <option value="Cardiology">Cardiology</option>
                          <option value="Dermatology & Aesthetics">
                            Dermatology &amp; Aesthetics
                          </option>
                          <option value="Orthopedics & Sports Medicine">
                            Orthopedics &amp; Sports Medicine
                          </option>
                          <option value="Pediatrics">Pediatrics</option>
                          <option value="Dentistry & Maxillofacial">
                            Dentistry &amp; Maxillofacial
                          </option>
                          <option value="General Practice / Internal Medicine">
                            General Practice / Internal Medicine
                          </option>
                          <option value="Clinic / Hospital Director">
                            Clinic / Hospital Director
                          </option>
                          <option value="Other Medical Specialty">
                            Other Medical Specialty
                          </option>
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#526173]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-hero-email"
                          className="sr-only"
                        >
                          Contact Email
                        </label>
                        <input
                          id="contact-hero-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Contact Email"
                          className="w-full rounded-xl border border-[#DFEAE6] bg-[#F9FCFA] px-4 py-3 text-[13.5px] text-[#0B2239] placeholder-[#6B7C8C] transition-all duration-200 focus:border-[#087B24] focus:bg-white focus:ring-3 focus:ring-[#087B24]/15 focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="group mt-1 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#086A22] px-6 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_-4px_rgba(8,106,34,0.38)] transition-all duration-200 hover:bg-[#06531A] hover:shadow-[0_12px_24px_-4px_rgba(8,106,34,0.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <span>
                          {isSubmitting
                            ? "Booking Session..."
                            : "Book Your Session"}
                        </span>
                        {!isSubmitting && (
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                        )}
                      </button>
                    </form>
                  </>
                ) : (
                  /* Interactive Confirmation State */
                  <div className="py-5 text-center">
                    <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF7EF] text-[#087B24] ring-4 ring-[#EAF7EF]/60">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-[20px] font-extrabold text-[#0B2239]">
                      Session Request Confirmed
                    </h3>
                    <p className="mx-auto mt-2 max-w-[330px] text-[13.5px] leading-[1.55] text-[#526173]">
                      Thank you,{" "}
                      <span className="font-semibold text-[#0B2239]">
                        {fullName}
                      </span>
                      . Our medical content strategist will send calendar
                      options for your{" "}
                      <span className="font-semibold text-[#005C5B]">
                        {specialty}
                      </span>{" "}
                      review to{" "}
                      <span className="font-semibold text-[#0B2239]">
                        {email}
                      </span>{" "}
                      within 1 business day.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DFEAE6] bg-[#F7FBF9] px-4 py-2 text-xs font-semibold text-[#14313B] transition-colors hover:bg-[#EAF7EF] hover:text-[#087B24]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Submit Another Inquiry</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Floating Bottom-Left Compliance Pill */}
              <div className="relative z-20 mt-3 flex justify-start sm:absolute sm:-bottom-3.5 sm:left-5 sm:mt-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFEAE6] bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#14313B] shadow-[0_6px_18px_rgba(11,34,57,0.07)] transition-transform duration-300 hover:-translate-y-0.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#087B24]" />
                  <span>Ethical &amp; compliant healthcare communication</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}