"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  FileCheck,
  Handshake,
  Lock,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import {
  doctorResponsibilities,
  responsibilityNotes,
  talkreachResponsibilities,
} from "@/data/servicePage";

const noteIcons = [FileCheck, Repeat, Lock];

export function Responsibilities() {
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  return (
    <section
      id="responsibilities"
      aria-labelledby="responsibilities-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Top 2-Column Editorial Header */}
        <div className="mb-10 grid gap-6 sm:mb-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-end lg:gap-16">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                Roles &amp; boundaries
              </p>
            </div>

            <h2
              id="responsibilities-heading"
              className="max-w-[18ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
            >
              Clear responsibilities,{" "}
              <span className="text-[#006D77]">professional boundaries</span>
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <div className="flex flex-col items-start gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3 py-1 text-[11.5px] font-bold text-[#0B2942]">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-svc-green-healthcare"
                />
                <span>Clinical Governance Built In</span>
              </span>

              <p className="max-w-[46ch] text-[15px] leading-[1.68] text-svc-navy/70 sm:text-[16px]">
                Talkreach manages the agreed digital communication and content
                execution. The responsible doctor retains authority over
                clinical accuracy and patient-care decisions.
              </p>
            </div>
          </ScrollReveal>
        </div>

        {/* Side-by-Side Ownership Split (Light Agency Card vs. Dark Clinical Authority Card) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
          {/* LEFT CARD: Talkreach Media Handles */}
          <ScrollReveal staggerDelay={80} className="h-full">
            <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] border border-[#DCE5E1] bg-white p-6 shadow-[0_12px_36px_rgba(11,41,66,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-svc-green-healthcare/40 hover:shadow-[0_20px_46px_rgba(11,41,66,0.085)] sm:p-8">
              {/* Top Emerald-to-Teal Accent Rim */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare opacity-85 transition-opacity duration-300 group-hover:opacity-100"
              />

              <div>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2] text-[#006D77] transition-all duration-300 group-hover:scale-105 group-hover:border-[#006D77] group-hover:bg-[#006D77] group-hover:text-white">
                    <Handshake
                      aria-hidden="true"
                      className="h-5 w-5"
                      strokeWidth={1.9}
                    />
                  </span>
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-svc-green-healthcare">
                      We own the workflow
                    </p>
                    <h3 className="text-[19px] font-extrabold tracking-[-0.02em] text-svc-navy sm:text-[21px]">
                      Talkreach Media handles
                    </h3>
                  </div>
                </div>

                <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                  {talkreachResponsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CircleCheck
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-svc-green-healthcare"
                        strokeWidth={2.2}
                      />
                      <span className="text-[13.5px] leading-[1.52] text-svc-navy/75 sm:text-[14px]">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-[12.5px] font-medium leading-[1.55] text-svc-navy/80">
                  End-to-end execution structured to save clinical hours every
                  week.
                </p>
              </div>
            </article>
          </ScrollReveal>

          {/* RIGHT CARD: Doctor / Clinic Retains (Deep Navy Contrast Card) */}
          <ScrollReveal staggerDelay={160} className="h-full">
            <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br from-[#071D30] via-svc-navy to-[#0B2942] p-6 text-white shadow-[0_20px_48px_rgba(7,29,48,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-svc-teal-blue/40 hover:shadow-[0_26px_54px_rgba(7,29,48,0.28)] sm:p-8">
              {/* Top Luminous Teal-to-Emerald Rim */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-svc-teal-blue via-svc-green-healthcare to-brand-olive-light"
              />

              {/* Subtle Corner Ambient Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -bottom-16 h-52 w-52 rounded-full bg-svc-teal-blue/15 blur-3xl"
              />

              <div className="relative z-10">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-svc-teal-blue/20 text-svc-green-healthcare ring-1 ring-svc-teal-blue/35 transition-all duration-300 group-hover:scale-105 group-hover:bg-svc-teal-blue group-hover:text-white">
                    <ShieldCheck
                      aria-hidden="true"
                      className="h-5 w-5"
                      strokeWidth={1.9}
                    />
                  </span>
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-olive-light/85">
                      You keep clinical authority
                    </p>
                    <h3 className="text-[19px] font-extrabold tracking-[-0.02em] text-white sm:text-[21px]">
                      Doctor / Clinic retains
                    </h3>
                  </div>
                </div>

                <ul className="mt-6 space-y-3">
                  {doctorResponsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CircleCheck
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-svc-green-healthcare"
                        strokeWidth={2.2}
                      />
                      <span className="text-[13.5px] leading-[1.52] text-white/85 sm:text-[14px]">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-6 border-t border-white/10 pt-4">
                <p className="text-[12.5px] leading-[1.58] text-white/65">
                  Clinical content is published only after the responsible
                  doctor approves it. Patient-care decisions always remain with
                  the clinic.
                </p>
              </div>
            </article>
          </ScrollReveal>
        </div>

        {/* Bottom 3 Operational Governance Note Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-6 lg:gap-6">
          {responsibilityNotes.map((note, index) => {
            const Icon = noteIcons[index] ?? FileCheck;
            const isSelected = activeNoteId === note.id;

            return (
              <ScrollReveal
                key={note.id}
                staggerDelay={100 + index * 70}
                className="h-full"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveNoteId((prev) =>
                      prev === note.id ? null : note.id
                    )
                  }
                  aria-pressed={isSelected}
                  className={`group flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 sm:p-6 ${
                    isSelected
                      ? "-translate-y-0.5 border-svc-green-healthcare/45 shadow-[0_14px_30px_rgba(11,41,66,0.07)] ring-2 ring-svc-green-healthcare/15"
                      : "border-[#DCE5E1] shadow-[0_8px_22px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-svc-green-healthcare/35 hover:shadow-[0_14px_30px_rgba(11,41,66,0.06)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE5E1] bg-[#F5F7F2] text-[#006D77] transition-colors duration-200 group-hover:border-[#006D77] group-hover:bg-[#006D77] group-hover:text-white">
                        <Icon
                          aria-hidden="true"
                          className="h-4 w-4"
                          strokeWidth={2}
                        />
                      </span>
                      <h3 className="text-[14.5px] font-bold leading-snug text-svc-navy group-hover:text-[#006D77]">
                        {note.title}
                      </h3>
                    </div>

                    <p className="mt-3 text-[13px] leading-[1.6] text-svc-navy/70 sm:text-[13.5px]">
                      {note.description}
                    </p>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Bottom CTA Strip */}
        <ScrollReveal
          staggerDelay={200}
          className="mt-8 flex justify-center sm:mt-10"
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