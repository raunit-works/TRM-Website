"use client";

import React, { useEffect, useRef, useState } from "react";
import { Container } from "@/components/ui/Container";
import { locationContent } from "@/data/contact";
import {
  MapPin,
  CheckCircle2,
  ArrowRight,
  Video,
  Globe,
} from "lucide-react";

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

export function ContactLocation() {
  const { ref, isVisible } = useInView(0.12);

  const handleScheduleOnlineCall = (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    const consultationSection = document.getElementById("consultation");
    if (consultationSection) {
      e.preventDefault();
      consultationSection.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  return (
    <section
      id="location"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          {/* LEFT COLUMN: HEADING, DESCRIPTION, BULLETS & CTA */}
          <div
            className={`flex flex-col items-center text-center transition-all duration-700 ease-out lg:items-start lg:text-left ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-5 opacity-0"
            }`}
          >
            {/* Eyebrow Pill */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-[#087B24]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
                Our Location
              </span>
            </div>

            {/* Section Heading */}
            <h2 className="text-[clamp(1.85rem,3.4vw,2.5rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
              {locationContent.heading}
            </h2>

            {/* Description */}
            <p className="mt-3.5 max-w-[490px] text-[15.5px] leading-[1.6] text-[#526173]">
              {locationContent.description}
            </p>

            {/* Key Service Highlights */}
            <ul className="mt-6 space-y-2.5 text-[14px] font-medium text-[#172C34]">
              <li className="flex items-center justify-center gap-2.5 lg:justify-start">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#087B24]" />
                <span>Comprehensive remote digital support</span>
              </li>
              <li className="flex items-center justify-center gap-2.5 lg:justify-start">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#087B24]" />
                <span>Pan-India &amp; international doctor consultation access</span>
              </li>
            </ul>

            {/* Working CTA Button (Smooth-scrolls to #consultation calendar) */}
            <div className="mt-7 w-full sm:w-auto">
              <a
                href="#consultation"
                onClick={handleScheduleOnlineCall}
                className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#086A22] px-6 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_14px_26px_-6px_rgba(8,106,34,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto"
              >
                <span>Schedule Online Call</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </div>

          {/* RIGHT COLUMN: SERVICE AREA & CONSULTATIONS CARD */}
          <div
            className={`transition-all duration-700 delay-150 ease-out ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            <div className="group relative overflow-hidden rounded-[26px] border border-[#DFEAE6] bg-white p-6 shadow-[0_14px_40px_rgba(11,49,66,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#087B24]/35 hover:shadow-[0_20px_48px_rgba(11,49,66,0.09)] sm:p-8">
              {/* Top Accent Bar */}
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B2239] via-[#005C5B] to-[#087B24]" />

              {/* Service Area Row */}
              <div className="flex items-start gap-4 pb-6">
                <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#DFEAE6] bg-[#EAF7EF] text-[#087B24] transition-all duration-300 group-hover:scale-105 group-hover:border-[#086A22] group-hover:bg-[#086A22] group-hover:text-white">
                  <MapPin className="h-5 w-5 shrink-0" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-[17px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#0B2239]">
                    Service Area
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[#526173]">
                    {locationContent.address}
                  </p>
                </div>
              </div>

              {/* Inner Consultations Highlight Box */}
              <div className="rounded-[20px] border border-[#DFEAE6] bg-[#EAF7EF]/75 p-5 text-[#075C25] transition-colors duration-300 group-hover:bg-[#EAF7EF] sm:p-6">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#087B24] shadow-2xs">
                    <Video className="h-4 w-4" />
                  </span>
                  <h4 className="text-[12.5px] font-extrabold uppercase tracking-[0.09em] text-[#14313B]">
                    Consultations
                  </h4>
                </div>

                <p className="text-[14px] leading-[1.58] text-[#173E2D]">
                  All consultations are conducted online. Schedule a virtual
                  meeting using the booking form above or contact us through
                  your preferred channel.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}