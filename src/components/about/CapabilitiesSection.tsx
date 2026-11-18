"use client";

import React, { useEffect, useRef, useState } from "react";
import { capabilities } from "@/data/about";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  Target,
  Layers3,
  Video,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

const capabilityBadges: Record<string, string> = {
  "Digital Strategy & Positioning": "Strategic Positioning",
  "Content Planning & Medical Communication Support": "Compliance Checklist",
  "Design & Video Production": "4K Cinematic Quality",
  "Profile Management & Performance Review": "Monthly Growth Reviews",
};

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

function getCapabilityIcon(title: string) {
  switch (title) {
    case "Digital Strategy & Positioning":
      return <Target className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Content Planning & Medical Communication Support":
      return <Layers3 className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Design & Video Production":
      return <Video className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Profile Management & Performance Review":
      return <Clock className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    default:
      return <Target className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
  }
}

function CapabilityCard({
  title,
  description,
  index,
  isVisible,
}: {
  title: string;
  description: string;
  index: number;
  isVisible: boolean;
}) {
  const staggerDelays = ["delay-0", "delay-100", "delay-200", "delay-300"];
  const stepNumber = String(index + 1).padStart(2, "0");
  const bottomTag = capabilityBadges[title] || "Doctor-Centric Delivery";

  return (
    <article
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-slate-200/90 bg-white p-6 shadow-[0_8px_24px_rgba(11,49,66,0.04)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[#076A22]/35 hover:shadow-[0_18px_38px_rgba(11,49,66,0.08)] md:p-7 ${
        staggerDelays[index % staggerDelays.length]
      } ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Top Emerald Accent Bar */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#076A22] to-emerald-400 opacity-85 transition-opacity duration-300 group-hover:opacity-100" />

      <div>
        {/* Top Row: Icon + Dashed Connector + CAPABILITY Pill */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-emerald-200/80 bg-[#EAF7EC] text-[#076A22] transition-all duration-300 group-hover:scale-105 group-hover:border-[#076A22] group-hover:bg-[#076A22] group-hover:text-white">
            {getCapabilityIcon(title)}
          </div>

          <div
            aria-hidden="true"
            className="h-px flex-1 border-t border-dashed border-emerald-200/90 transition-colors duration-300 group-hover:border-[#076A22]/40"
          />

          <span className="shrink-0 rounded-full border border-emerald-200/80 bg-[#EAF7EC]/90 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#076A22] transition-colors duration-300 group-hover:bg-[#076A22] group-hover:text-white">
            CAPABILITY {stepNumber}
          </span>
        </div>

        {/* Title */}
        <h3 className="mb-3 text-[18px] font-extrabold leading-[1.2] tracking-[-0.025em] text-[#081B34] transition-colors duration-200 group-hover:text-[#076A22]">
          {title}
        </h3>

        {/* Description */}
        <p className="text-[14.5px] leading-[1.58] text-[#344653]">
          {description}
        </p>
      </div>

      {/* Bottom Tag Pill + Arrow Indicator */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/90 px-3 py-1 text-xs font-semibold text-[#14313B] transition-colors duration-300 group-hover:border-emerald-200 group-hover:bg-[#EAF7EC]/70 group-hover:text-[#076A22]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#076A22]" />
          <span>{bottomTag}</span>
        </span>

        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#EAF7EC] group-hover:text-[#076A22]">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}

export function CapabilitiesSection() {
  const { ref, isVisible } = useInView(0.12);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-12 lg:py-16"
    >
      <Container>
        <div
          className={`mb-8 transition-all duration-700 ease-out sm:mb-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <SectionHeading
            eyebrow="What we deliver"
            heading="Specialised capabilities for doctor practices"
            align="center"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {capabilities.map((capability, index) => (
            <CapabilityCard
              key={capability.title}
              title={capability.title}
              description={capability.description}
              index={index}
              isVisible={isVisible}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}