
"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { faqs } from "@/data/faqs";
import { siteConfig } from "@/data/site";

/**
 * Decorative background.
 * Uses only CSS and inline SVG.
 */
function FAQDecorations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Upper-right green curve */}
      <div
        className="
          absolute -right-[150px] -top-[235px]
          h-[340px] w-[540px]
          rotate-[14deg] rounded-[50%]
          bg-brand-soft-light/80
          sm:-right-[130px] sm:-top-[270px]
          sm:h-[425px] sm:w-[700px]
          xl:-right-[180px] xl:-top-[330px]
          xl:h-[460px] xl:w-[700px]
        "
      />

      {/* Soft mint background glow */}
      <div
        className="
          absolute -right-[4%] top-[22%]
          h-[420px] w-[65%]
          rounded-full bg-brand-soft-light/40
          blur-[80px] xl:top-[8%]
        "
      />

      {/* Lower-left decorative shape */}
      <div
        className="
          absolute -bottom-[220px] -left-[160px]
          h-[360px] w-[620px]
          rotate-[-13deg] rounded-[50%]
          bg-brand-soft-light/60
          xl:-bottom-[270px] xl:left-[22%]
          xl:h-[385px] xl:w-[620px]
        "
      />

      {/* Layered green landscape */}
      <svg
        className="
          absolute inset-x-0 bottom-0
          h-[118px] w-full
          sm:h-[150px] xl:h-[125px]
        "
        viewBox="0 0 1600 180"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          d="M0 82 C180 30 260 150 460 114 S770 70 920 126 S1210 152 1410 74 S1520 60 1600 83 L1600 180 L0 180 Z"
          fill="#F5F7F2"
        />

        <path
          d="M0 118 C170 52 295 151 440 135 S750 58 960 119 S1250 145 1450 88 S1530 77 1600 97 L1600 180 L0 180 Z"
          fill="#E8EDDA"
          opacity="0.85"
        />

        <path
          d="M0 154 C155 103 255 181 420 154 S710 105 910 148 S1250 162 1420 125 S1520 106 1600 120 L1600 180 L0 180 Z"
          fill="#798C35"
          opacity="0.57"
        />
      </svg>
    </div>
  );
}

export function FAQSection() {
  // First FAQ expanded by default
  const [openIndex, setOpenIndex] =
    useState<number | null>(0);

  const instanceId = useId();

  return (
    <section
      id="faqs"
      aria-labelledby="faqs-heading"
      className="
        bg-brand-background px-3 py-9 text-primary
        sm:px-5 sm:py-12
        xl:px-7 xl:py-14
      "
    >
      {/* Main rounded section */}
      <div
        className="
          relative isolate mx-auto w-full
          max-w-[1920px] overflow-hidden
          rounded-panel
          border border-border
          bg-white
          shadow-panel
        "
      >
        <FAQDecorations />

        {/* Desktop: 2 columns. Mobile: stacked */}
        <div
          className="
            relative z-10 grid gap-y-9
            px-5 pb-[110px] pt-8
            sm:px-10 sm:pb-[125px] sm:pt-10
            lg:px-14
            xl:min-h-[470px]
            xl:grid-cols-[minmax(0,0.83fr)_minmax(0,1.42fr)]
            xl:grid-rows-[auto_1fr]
            xl:gap-x-14 xl:gap-y-0
            xl:px-[clamp(45px,4.7vw,100px)]
            xl:pb-[60px]
            xl:pt-[clamp(36px,3vw,56px)]
            2xl:gap-x-20
          "
        >
          {/* LEFT: Heading and description */}
          <div
            className="
              min-w-0
              xl:col-start-1 xl:row-start-1
            "
          >
            {/* Eyebrow */}
            <div className="flex items-center gap-4 sm:gap-5">
              <span
                className="
                  text-[14px] font-semibold
                  uppercase tracking-[0.2em]
                  text-secondary
                  sm:text-[17px]
                "
              >
                FAQs
              </span>

              <span
                aria-hidden="true"
                className="
                  h-[2px] w-[52px]
                  bg-secondary
                  sm:w-[65px]
                "
              />
            </div>

            {/* Main heading */}
            <h2
              id="faqs-heading"
              className="
                mt-5
                text-[clamp(2.55rem,7vw,4.5rem)]
                font-bold
                leading-[1.08]
                tracking-[-0.045em]
                text-primary
                xl:text-[clamp(2.65rem,3.75vw,4.7rem)]
              "
            >
              Frequently
              <br />
              Asked{" "}
              <span className="text-secondary">
                Questions
              </span>
            </h2>

            {/* Description */}
            <p
              className="
                mt-6 max-w-[570px]
                text-[16px] leading-[1.7]
                text-text-secondary
                sm:text-[20px]
                xl:max-w-[440px]
                xl:text-[clamp(17px,1.35vw,25px)]
              "
            >
              Quick answers to common questions about
              our process, services and working model.
            </p>
          </div>

          {/* RIGHT: FAQ accordion */}
          <div
            className="
              min-w-0 space-y-3
              sm:space-y-3.5
              xl:col-start-2
              xl:row-span-2
              xl:row-start-1
            "
          >
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;

              const questionId =
                `${instanceId}-question-${index}`;

              const answerId =
                `${instanceId}-answer-${index}`;

              return (
                <article
                  key={faq.id}
                  className="
                    overflow-hidden rounded-card
                    bg-white
                    shadow-card
                  "
                >
                  <h3>
                    <button
                      type="button"
                      id={questionId}
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() =>
                        setOpenIndex(
                          isOpen ? null : index
                        )
                      }
                      className={[
                        "flex min-h-[68px] w-full",
                        "items-center justify-between",
                        "                        gap-5 rounded-card",
                        "px-5 py-4 text-left",
                        "text-[16px] font-semibold leading-[1.34]",
                        "text-primary",
                        "sm:min-h-[76px]",
                        "sm:px-7 sm:text-[19px]",
                        "xl:min-h-[66px] xl:px-7 xl:py-4",
                        "xl:text-[clamp(17px,1.23vw,25px)]",
                        "transition-colors duration-fast",
                        "focus-visible:outline-none",
                        "focus-visible:ring-2",
                        "focus-visible:ring-inset",
                        "focus-visible:ring-secondary",
                        isOpen
                          ? "bg-brand-background"
                          : "bg-white hover:bg-brand-background",
                      ].join(" ")}
                    >
                      <span>
                        {faq.question}
                      </span>

                      {/* Accordion arrow */}
                      <ChevronDown
                        aria-hidden="true"
                        className={`
                          h-6 w-6 shrink-0
                          stroke-[2.5]
                          transition-transform duration-fast
                          ${isOpen ? "rotate-180" : ""}
                        `}
                      />
                    </button>
                  </h3>

                  {/* Expandable answer */}
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={questionId}
                    hidden={!isOpen}
                  >
                    <p
                      className="
                        px-5 pb-6 pt-4
                        text-[15px] leading-[1.7]
                        text-text-secondary
                        sm:px-7 sm:text-[18px]
                        xl:px-9 xl:pb-6 xl:pt-3
                        xl:text-[clamp(16px,1.15vw,23px)]
                      "
                    >
                      {faq.answer}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* CTA: left on desktop, bottom on mobile */}
          <div
            className="
              flex justify-center
              xl:col-start-1
              xl:row-start-2
              xl:items-start
              xl:justify-start
              xl:pt-10
            "
          >
            <Link
              href={siteConfig.cta.reviewHref}
              className="
                group inline-flex min-h-[56px]
                items-center justify-center gap-5
                rounded-full bg-secondary
                px-8 py-3.5
                text-[17px] font-semibold text-white
                shadow-[0_8px_18px_rgba(0,109,119,0.25)]
                transition-colors duration-fast
                hover:bg-secondary-hover
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-secondary
                focus-visible:ring-offset-4
                sm:min-h-[62px]
                sm:px-10 sm:text-[20px]
              "
            >
              Ask a Question

              <ArrowRight
                aria-hidden="true"
                className="
                  h-5 w-5
                  transition-transform duration-200
                  group-hover:translate-x-1
                  sm:h-6 sm:w-6
                "
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
