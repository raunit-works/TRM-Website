"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Users,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

import { siteConfig } from "@/data/site";

// --------------------------------------------------
// BENEFITS
// --------------------------------------------------

const benefitItems = [
  {
    icon: Users,
    title: "Be Discoverable",
    description: "by the Right Audience",
    pill: "Audience Target",
  },
  {
    icon: ShieldCheck,
    title: "Build Trust",
    description: "with Quality Content",
    pill: "Ethics & Compliance",
  },
  {
    icon: TrendingUp,
    title: "Create Practice",
    description: "Growth",
    pill: "Patient Flow",
  },
];

// --------------------------------------------------
// CUSTOM BRAND ICONS
// --------------------------------------------------

type BrandIconProps = {
  className?: string;
};

function InstagramBrandIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="platform-instagram-gradient"
          x1="7"
          y1="41"
          x2="41"
          y2="7"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFD600" />
          <stop offset="0.35" stopColor="#FF7A00" />
          <stop offset="0.62" stopColor="#FF0069" />
          <stop offset="0.82" stopColor="#D300C5" />
          <stop offset="1" stopColor="#7638FA" />
        </linearGradient>
      </defs>

      <rect
        x="6"
        y="6"
        width="36"
        height="36"
        rx="10"
        stroke="url(#platform-instagram-gradient)"
        strokeWidth="4.5"
      />

      <circle
        cx="24"
        cy="24"
        r="8.5"
        stroke="url(#platform-instagram-gradient)"
        strokeWidth="4.5"
      />

      <circle cx="35" cy="13" r="2.7" fill="#D300C5" />
    </svg>
  );
}

function MetaBrandIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 29C7.5 18.5 13.1 8 19 8C26 8 29.5 25.5 34 32C35.7 34.4 37.4 36 39.2 36C43.1 36 45 30.1 45 23.5C45 16.1 41.5 10 36.5 10C30.5 10 25.4 20 21.2 26.8C18.1 31.8 15.5 36 11.7 36C7.5 36 4 30.8 4 23.7C4 16.5 7.5 10.5 12.5 10.5C18.6 10.5 24 24 28 30.7"
        stroke="#0866FF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function YouTubeBrandIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="9" width="42" height="30" rx="8" fill="#FF0000" />
      <path d="M20 16.5L32 24L20 31.5V16.5Z" fill="white" />
    </svg>
  );
}

function LinkedInBrandIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="4" width="40" height="40" rx="6" fill="#0A66C2" />
      <circle cx="14" cy="15" r="3" fill="white" />
      <path
        d="M11 20H17V37H11V20ZM21 20H27V22.4C28.2 20.7 30.1 19.5 32.7 19.5C37.5 19.5 38 23 38 27V37H32V28.3C32 26.2 31.9 23.7 29.2 23.7C26.5 23.7 26 25.9 26 28.1V37H21V20Z"
        fill="white"
      />
    </svg>
  );
}

function WhatsAppBusinessBrandIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 5.5C14.1 5.5 6.2 13.4 6.2 23.2C6.2 26.7 7.2 30 9 32.8L6.5 41L15 38.7C17.7 40.2 20.8 41 24 41C33.8 41 41.8 33 41.8 23.2C41.8 13.4 33.8 5.5 24 5.5Z"
        stroke="#25D366"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill="#25D366"
      >
        B
      </text>
    </svg>
  );
}

// --------------------------------------------------
// PLATFORMS
// --------------------------------------------------

const platformItems = [
  { name: "Instagram", icon: InstagramBrandIcon },
  { name: "Meta", icon: MetaBrandIcon },
  { name: "YouTube", icon: YouTubeBrandIcon },
  { name: "LinkedIn", icon: LinkedInBrandIcon },
  { name: "WhatsApp Business", icon: WhatsAppBusinessBrandIcon },
];

// --------------------------------------------------
// SCROLL REVEAL HOOK
// --------------------------------------------------

function useInView(threshold = 0.14) {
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

// --------------------------------------------------
// MAIN SECTION
// --------------------------------------------------

export function PlatformsCTASection() {
  const consultationHref = siteConfig.cta.reviewHref || "/contact";
  const [activePlatform, setActivePlatform] = useState<string | null>(null);
  const { ref, isVisible } = useInView(0.12);

  const handleConsultationClick = (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (!consultationHref.startsWith("#")) return;
    const target = document.getElementById(consultationHref.slice(1));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstInput = target.querySelector<HTMLInputElement>(
        "input, select, textarea"
      );
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 400);
      }
    }
  };

  return (
    <section
      id="contact"
      ref={ref}
      className="w-full bg-white py-10 sm:py-12 lg:py-16"
    >
      <div className="mx-auto w-full max-w-[1560px] px-4 sm:px-6 xl:px-8">
        <div
          className={`relative isolate overflow-hidden rounded-[26px] border border-[#DDE8DC] bg-white shadow-[0_14px_44px_rgba(20,50,20,0.06)] transition-all duration-700 ease-out sm:rounded-[30px] xl:min-h-[370px] ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          {/* Top Subtle Brand Rim */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 z-20 h-1 bg-gradient-to-r from-[#10263E] via-[#34751B] to-[#48B52A]"
          />

          {/* Soft Ambient Corner Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-20 z-0 h-72 w-72 rounded-full bg-[#D8EEDC]/75 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 z-0 h-72 w-72 rounded-full bg-[#C8EBD3]/65 blur-3xl"
          />

          {/* MAIN RESPONSIVE 3-COLUMN DESKTOP / STACKED MOBILE GRID */}
          <div className="relative z-10 grid grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1.38fr)_minmax(0,1.04fr)]">
            {/* ================================== */}
            {/* COLUMN 1: HEADLINE                 */}
            {/* ================================== */}
            <div className="flex min-w-0 flex-col justify-center border-b border-[#E3ECE1] px-6 py-8 sm:px-8 sm:py-10 lg:border-r lg:border-b-0 xl:px-9 xl:py-11">
              {/* Eyebrow Label with flanking green lines */}
              <div className="mx-auto flex w-full items-center justify-center gap-3 lg:mx-0 lg:justify-start">
                <span className="h-[2px] w-7 shrink-0 rounded-full bg-[#34751B]" />
                <p className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.18em] text-[#34751B] sm:text-xs">
                  Go Multi-Platform
                </p>
                <span className="h-[2px] w-7 shrink-0 rounded-full bg-[#34751B]" />
              </div>

              {/* Main Heading */}
              <h2 className="mt-4 w-full text-center text-[clamp(2rem,4.5vw,2.75rem)] font-extrabold leading-[1.09] tracking-[-0.04em] text-[#10263E] lg:text-left xl:text-[clamp(2.15rem,2.4vw,2.85rem)]">
                <span className="block">Let’s Build Your</span>
                <span className="block">Digital Presence</span>
                <span className="relative mt-0.5 inline-block text-[#34751B]">
                  Across Platforms.
                  {/* Slanted Green Brush Underline */}
                  <span
                    aria-hidden="true"
                    className={`mt-2 block h-[5px] w-full origin-left -rotate-1 rounded-full bg-gradient-to-r from-[#34751B] to-[#48B52A] transition-transform duration-700 delay-300 ease-out ${
                      isVisible ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </span>
              </h2>
            </div>

            {/* ================================== */}
            {/* COLUMN 2: 3 VALUE PILLARS          */}
            {/* ================================== */}
            <div className="min-w-0 border-b border-[#E3ECE1] px-5 py-7 sm:px-7 sm:py-9 lg:border-b-0 xl:px-7 xl:py-10">
              <div className="grid h-full grid-cols-1 content-center gap-3.5 sm:grid-cols-3 sm:items-stretch sm:gap-4 xl:gap-5">
                {benefitItems.map(
                  ({ icon: Icon, title, description, pill }, index) => (
                    <div
                      key={title}
                      style={{ transitionDelay: `${index * 100 + 150}ms` }}
                      className={`group flex min-w-0 items-center justify-between gap-3.5 rounded-2xl border border-[#E7EFE6] bg-[#FAFDF9]/80 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#34751B]/30 hover:bg-white hover:shadow-[0_12px_28px_rgba(52,117,27,0.08)] sm:flex-col sm:items-center sm:justify-center sm:border-transparent sm:bg-transparent sm:p-3 sm:text-center sm:hover:border-[#E7EFE6] sm:hover:bg-[#FAFDF9] ${
                        isVisible
                          ? "translate-y-0 opacity-100"
                          : "translate-y-4 opacity-0"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5 sm:flex-col sm:gap-3">
                        {/* Icon Badge */}
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#F1F8F0] to-[#E1F2E1] text-[#34751B] shadow-[0_6px_16px_rgba(52,117,27,0.08)] transition-all duration-300 group-hover:scale-105 group-hover:from-[#34751B] group-hover:to-[#285C14] group-hover:text-white sm:h-[68px] sm:w-[68px] xl:h-[74px] xl:w-[74px]">
                          <Icon
                            className="h-7 w-7 xl:h-8 xl:w-8"
                            strokeWidth={2.1}
                            aria-hidden="true"
                          />
                        </div>

                        {/* Text */}
                        <div className="min-w-0">
                          <h3 className="text-[15.5px] font-extrabold leading-snug tracking-[-0.025em] text-[#10263E] sm:text-[16px] xl:text-[17px]">
                            {title}
                          </h3>
                          <p className="mt-0.5 text-[13px] leading-snug text-[#3B4E63] sm:text-[13.5px] xl:text-[14px]">
                            {description}
                          </p>
                          <span className="mt-2 inline-block rounded-full bg-[#EAF6EA] px-2.5 py-0.5 text-[10.5px] font-bold text-[#34751B] sm:hidden">
                            {pill}
                          </span>
                        </div>
                      </div>

                      {/* Mobile right arrow indicator */}
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#34751B]/60 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#34751B] sm:hidden"
                      />
                    </div>
                  )
                )}
              </div>
            </div>

            {/* ================================== */}
            {/* COLUMN 3: PLATFORMS + CTA          */}
            {/* ================================== */}
            <div className="flex min-w-0 flex-col justify-center gap-5 px-5 py-7 sm:px-8 sm:py-9 lg:col-span-2 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:border-t lg:border-[#E3ECE1] xl:col-span-1 xl:flex-col xl:items-stretch xl:justify-center xl:gap-5 xl:border-t-0 xl:border-l xl:px-8">
              {/* Interactive Platform Tiles */}
              <div className="w-full lg:min-w-0 lg:flex-1 xl:flex-none">
                <div className="grid w-full grid-cols-5 items-center gap-2.5 sm:gap-3">
                  {platformItems.map(({ name, icon: Icon }) => {
                    const isSelected = activePlatform === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() =>
                          setActivePlatform((prev) =>
                            prev === name ? null : name
                          )
                        }
                        aria-pressed={isSelected}
                        aria-label={`${name} strategy support`}
                        title={name}
                        className={`group mx-auto flex aspect-square w-full max-w-[68px] cursor-pointer items-center justify-center rounded-[16px] border bg-white shadow-[0_6px_16px_rgba(20,50,20,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[#34751B]/40 hover:shadow-[0_10px_22px_rgba(20,50,20,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34751B] focus-visible:ring-offset-2 sm:rounded-[18px] ${
                          isSelected
                            ? "-translate-y-1 border-[#34751B] ring-2 ring-[#34751B]/20"
                            : "border-[#EBF0EA]"
                        }`}
                      >
                        <Icon className="h-7 w-7 transition-transform duration-200 group-hover:scale-110 sm:h-8 sm:w-8 xl:h-9 xl:w-9" />
                      </button>
                    );
                  })}
                </div>

                {/* Subtle Selected Platform Feedback Pill */}
                <p className="mt-2.5 text-center text-[11.5px] font-medium text-[#4A5E73] lg:text-left xl:text-center">
                  {activePlatform ? (
                    <>
                      Tailored medical content &amp; growth strategy for{" "}
                      <span className="font-bold text-[#34751B]">
                        {activePlatform}
                      </span>
                    </>
                  ) : (
                    "Coordinated presence across all 5 channels"
                  )}
                </p>
              </div>

              {/* Working Consultation CTA Button */}
              <Link
                href={consultationHref}
                onClick={handleConsultationClick}
                className="group inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-[#34751B] px-6 py-3.5 text-center text-[15px] font-bold tracking-[-0.015em] text-white shadow-[0_10px_24px_-6px_rgba(52,117,27,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#285C14] hover:shadow-[0_14px_28px_-6px_rgba(52,117,27,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34751B] focus-visible:ring-offset-2 sm:min-h-[58px] sm:text-[16px] lg:w-auto lg:shrink-0 lg:px-7 xl:w-full"
              >
                <span>Book a Consultation</span>
                <ArrowRight
                  size={20}
                  strokeWidth={2.2}
                  className="shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}