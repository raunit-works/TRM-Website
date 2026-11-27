"use client";

import React, { useEffect, useRef, useState } from "react";
import { corePrinciples } from "@/data/about";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { UserRound, Shield, Layout, Clock } from "lucide-react";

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

function getPrincipleIcon(title: string) {
  switch (title) {
    case "Trust & Ethics":
      return <Shield className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Doctor-First Approach":
      return <UserRound className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Quality & Credibility":
      return <Layout className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    case "Long-Term Thinking":
      return <Clock className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
    default:
      return <UserRound className="h-5 w-5 shrink-0" strokeWidth={1.9} />;
  }
}

function PrincipleCard({
  principle,
  index,
  isVisible,
}: {
  principle: (typeof corePrinciples)[0];
  index: number;
  isVisible: boolean;
}) {
  const staggerDelays = [
    "delay-0",
    "delay-100",
    "delay-200",
    "delay-300",
  ];

  return (
    <article
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-[0_8px_24px_rgba(11,41,66,0.04)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[#006D77]/35 hover:shadow-[0_16px_36px_rgba(11,41,66,0.08)] md:p-7 ${
        staggerDelays[index % staggerDelays.length]
      } ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Top Green Accent Bar */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#006D77] to-brand-olive-light opacity-80 transition-opacity duration-300 group-hover:opacity-100" />

      <div>
        {/* Top Row: Icon Box + Subtle Index Pill */}
        <div className="mb-5 flex items-center justify-between">
          <span className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[14px] border border-brand-olive-light/70 bg-[#F5F7F2] text-[#006D77] transition-all duration-300 group-hover:scale-105 group-hover:border-[#006D77] group-hover:bg-[#006D77] group-hover:text-white">
            {getPrincipleIcon(principle.title)}
          </span>

          <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#596B75] transition-colors duration-300 group-hover:border-brand-olive-light group-hover:bg-[#F5F7F2] group-hover:text-[#006D77]">
            0{index + 1}
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-[18px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#0B2942] transition-colors duration-200 group-hover:text-[#006D77]">
          {principle.title}
        </h3>

        <p className="mt-2.5 text-[14px] leading-[1.55] text-[#596B75]">
          {principle.description}
        </p>
      </div>
    </article>
  );
}

export function PrinciplesSection() {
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
            eyebrow="Our Core Principles"
            heading="Guiding every doctor partnership"
            align="center"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {corePrinciples.map((principle, index) => (
            <PrincipleCard
              key={principle.id}
              principle={principle}
              index={index}
              isVisible={isVisible}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}