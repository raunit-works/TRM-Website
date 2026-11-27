"use client";

import React from "react";
import {
  BarChart3,
  BookOpenText,
  Clapperboard,
  Compass,
  LayoutTemplate,
  ArrowRight,
  Sparkles,
  Check,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { servicePillars, type ServicePillar } from "@/data/servicePage";

const pillarIcons: Record<string, LucideIcon> = {
  Compass,
  LayoutTemplate,
  BookOpenText,
  Clapperboard,
  BarChart3,
};

const iconStyles = (color: ServicePillar["iconColor"]) =>
  color === "green"
    ? "bg-svc-green-healthcare/12 text-svc-green-healthcare ring-1 ring-svc-green-healthcare/25 group-hover:bg-svc-green-healthcare group-hover:text-white"
    : "bg-svc-teal-blue/12 text-svc-green-healthcare ring-1 ring-svc-teal-blue/25 group-hover:bg-svc-teal-blue group-hover:text-white";

function ServicePillarCard({
  pillar,
  featured = false,
}: {
  pillar: ServicePillar;
  featured?: boolean;
}) {
  const Icon = pillarIcons[pillar.icon] ?? Compass;
  const formattedNumber = String(pillar.number).padStart(2, "0");

  const handleExploreDetails = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const targetId = `detail-${pillar.id}`;
    const targetEl = document.getElementById(targetId);

    if (targetEl) {
      e.preventDefault();
      window.history.pushState(null, "", `#${targetId}`);
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scopeList = (
    <ul
      className={
        featured
          ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          : "mt-5 space-y-2.5"
      }
    >
      {pillar.scope.map((item) => (
        <li
          key={item}
          className="flex items-start gap-2.5 text-[13.5px] leading-[1.55] text-svc-navy/75 sm:text-[14px]"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-svc-green-healthcare/12 text-svc-green-healthcare"
          >
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <article
      className={[
        "group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] border bg-white transition-all duration-300 ease-out",
        featured
          ? "border-svc-green-healthcare/30 p-6 shadow-[0_14px_38px_rgba(15,23,42,0.06)] hover:-translate-y-1 hover:border-svc-green-healthcare/55 hover:shadow-[0_22px_48px_rgba(15,23,42,0.09)] sm:p-8 lg:p-9"
          : "border-svc-navy/10 p-6 shadow-[0_10px_30px_rgba(15,23,42,0.04)] hover:-translate-y-1 hover:border-svc-teal-blue/40 hover:shadow-[0_20px_44px_rgba(15,23,42,0.08)] sm:p-7",
      ].join(" ")}
    >
      {/* Top Gradient Accent Bar */}
      <div
        aria-hidden="true"
        className={[
          "absolute inset-x-0 top-0 transition-opacity duration-300",
          featured
            ? "h-1.5 bg-gradient-to-r from-svc-navy via-svc-green-healthcare to-brand-olive-light opacity-100"
            : "h-1 bg-gradient-to-r from-svc-navy via-svc-teal-blue to-svc-green-healthcare opacity-80 group-hover:opacity-100",
        ].join(" ")}
      />

      <div>
        {/* Card Header: Icon + Large Watermark Pillar Number */}
        <div className="flex items-start justify-between gap-4">
          <span
            className={[
              "flex shrink-0 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-105",
              iconStyles(pillar.iconColor),
              featured ? "h-13 w-13 sm:h-14 sm:w-14" : "h-12 w-12",
            ].join(" ")}
          >
            <Icon
              aria-hidden="true"
              className={featured ? "h-6 w-6" : "h-5 w-5"}
              strokeWidth={1.9}
            />
          </span>

          <span
            aria-hidden="true"
            className="select-none text-[38px] font-extrabold leading-none tracking-[-0.06em] text-svc-navy/50 transition-colors duration-300 group-hover:text-svc-green-healthcare/60 sm:text-[48px]"
          >
            {formattedNumber}
          </span>
        </div>

        {/* Featured Full-Width Card Body vs. Standard 2-Column Card Body */}
        {featured ? (
          <div className="mt-5 grid items-center gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
            <div>
              <h3 className="text-[20px] font-extrabold leading-[1.22] tracking-[-0.025em] text-svc-navy transition-colors duration-200 group-hover:text-svc-green-healthcare sm:text-[25px]">
                {pillar.title}
              </h3>

              <p className="mt-3 max-w-[52ch] text-[14.5px] leading-[1.65] text-svc-navy/70 sm:text-[15.5px]">
                {pillar.description}
              </p>

              <div className="mt-6">
                <a
                  href={`#detail-${pillar.id}`}
                  onClick={handleExploreDetails}
                  className="group/link inline-flex min-h-[42px] items-center gap-2 rounded-full bg-svc-green-healthcare/10 px-4 py-2 text-[13.5px] font-bold text-svc-green-healthcare transition-all duration-200 hover:bg-svc-green-healthcare hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2"
                >
                  <span>Explore details</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1"
                  />
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-[#DCE5E1] bg-[#F5F7F2] p-5 sm:p-6">
              <p className="mb-3.5 text-[11px] font-bold uppercase tracking-[0.14em] text-svc-navy/80">
                Included in this pillar
              </p>
              {scopeList}
            </div>
          </div>
        ) : (
          <>
            <h3 className="mt-5 text-[18px] font-extrabold leading-[1.25] tracking-[-0.02em] text-svc-navy transition-colors duration-200 group-hover:text-svc-green-healthcare sm:text-[19.5px]">
              {pillar.title}
            </h3>

            <p className="mt-2.5 text-[14px] leading-[1.6] text-svc-navy/68 sm:text-[14.5px]">
              {pillar.description}
            </p>

            {scopeList}
          </>
        )}
      </div>

      {/* Bottom Action Footer for Standard Cards */}
      {!featured && (
        <div className="mt-6 border-t border-slate-100 pt-4">
          <a
            href={`#detail-${pillar.id}`}
            onClick={handleExploreDetails}
            className="group/link inline-flex items-center gap-1.5 text-[13.5px] font-bold text-svc-green-healthcare transition-colors duration-200 hover:text-svc-green-healthcare focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-teal-blue focus-visible:ring-offset-2"
          >
            <span>Explore details</span>
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1"
            />
          </a>
        </div>
      )}
    </article>
  );
}

export function ServicePillars() {
  return (
    <section
      id="services"
      aria-labelledby="pillars-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        {/* Section Header */}
        <div className="mb-8 flex flex-col gap-4 sm:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <ScrollReveal staggerDelay={40}>
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <Sparkles
                aria-hidden="true"
                className="h-3.5 w-3.5 text-svc-green-healthcare"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B2942]">
                What we do
              </p>
            </div>

            <h2
              id="pillars-heading"
              className="max-w-[18ch] text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
            >
              The five service pillars
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <p className="max-w-[42ch] text-[15px] leading-[1.65] text-svc-navy/70 sm:text-[16px]">
              Five connected workstreams that move from positioning to
              production, publishing and reporting.
            </p>
          </ScrollReveal>
        </div>

        {/* 1 Full-Width Featured Card + 2x2 Grid (Desktop) / Stacked (Mobile) */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
          {servicePillars.map((pillar, index) => (
            <ScrollReveal
              key={pillar.id}
              className={index === 0 ? "md:col-span-2" : "h-full"}
              staggerDelay={100 + index * 75}
            >
              <ServicePillarCard pillar={pillar} featured={index === 0} />
            </ScrollReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}