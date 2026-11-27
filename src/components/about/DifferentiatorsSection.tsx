"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { differentiators } from "@/data/about";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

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

function DifferentiatorCard({
  title,
  text,
  index,
  isVisible,
}: {
  title: string;
  text: string;
  index: number;
  isVisible: boolean;
}) {
  const staggerDelays = [
    "delay-0",
    "delay-100",
    "delay-200",
    "delay-300",
  ];
  const itemNumber = String(index + 1).padStart(2, "0");

  return (
    <article
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-slate-200/90 bg-white p-6 shadow-[0_8px_24px_rgba(11,41,66,0.04)] transition-all duration-500 ease-out hover:-translate-y-1 hover:border-[#006D77]/35 hover:shadow-[0_16px_36px_rgba(11,41,66,0.07)] sm:p-7 ${
        staggerDelays[index % staggerDelays.length]
      } ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Left Vertical Accent Strip */}
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#006D77] to-brand-olive-light opacity-75 transition-opacity duration-300 group-hover:opacity-100" />

      <div>
        {/* Top Row: Eyebrow Badge + Index */}
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F7F2] text-[#006D77] transition-colors duration-300 group-hover:bg-[#006D77] group-hover:text-white">
              <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <p className="text-[12px] font-bold uppercase tracking-[0.07em] text-[#0B2942] transition-colors group-hover:text-[#006D77]">
              {title}
            </p>
          </div>

          <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#596B75] transition-colors group-hover:border-brand-olive-light group-hover:bg-[#F5F7F2] group-hover:text-[#006D77]">
            {itemNumber}
          </span>
        </div>

        {/* Body Copy */}
        <p className="text-[15px] leading-[1.6] text-[#596B75]">
          {text}
        </p>
      </div>
    </article>
  );
}

export function DifferentiatorsSection() {
  const { ref, isVisible } = useInView(0.12);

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
            eyebrow="Why choose us"
            heading="What makes Talkreach different"
            align="center"
          />
        </div>

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
          {differentiators.map((differentiator, index) => (
            <DifferentiatorCard
              key={differentiator.title}
              title={differentiator.title}
              text={differentiator.text}
              index={index}
              isVisible={isVisible}
            />
          ))}
        </div>

        {/* Subtle Bottom Reassurance Pill */}
        <div
          className={`mt-8 flex justify-center transition-all duration-700 delay-300 ease-out sm:mt-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-olive-light/80 bg-[#F5F7F2]/70 px-4 py-2 text-xs font-semibold text-[#0B2942]">
            <Sparkles className="h-3.5 w-3.5 text-[#006D77]" />
            <span>
              Dedicated medical content workflows built around clinical integrity
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}