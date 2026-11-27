
import {
  LockKeyhole,
  MessageCircleMore,
  ShieldCheck,
  ShieldPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { trustItems } from "@/data/trust";
import type { TrustItem } from "@/types";

const trustIcons: Record<TrustItem["icon"], LucideIcon> = {
  ownership: UserRound,
  approval: ShieldCheck,
  confidentiality: LockKeyhole,
  communication: MessageCircleMore,
};

/* =========================================
   PLATFORM BRAND ICONS
========================================= */

type PlatformName =
  | "Instagram"
  | "Meta"
  | "YouTube"
  | "LinkedIn";

function BrandLogo({
  name,
}: {
  name: PlatformName;
}) {
  switch (name) {
    case "Instagram":
      return (
        <svg
          viewBox="0 0 48 48"
          className="h-5 w-5 shrink-0 sm:h-8 sm:w-8"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="trust-instagram"
              x1="0"
              y1="1"
              x2="1"
              y2="0"
            >
              <stop offset="0" stopColor="#FEDA75" />
              <stop offset=".35" stopColor="#FA7E1E" />
              <stop offset=".68" stopColor="#D62976" />
              <stop offset="1" stopColor="#962FBF" />
            </linearGradient>
          </defs>

          <rect
            x="6"
            y="6"
            width="36"
            height="36"
            rx="11"
            fill="none"
            stroke="url(#trust-instagram)"
            strokeWidth="5"
          />
          <circle
            cx="24"
            cy="24"
            r="9"
            fill="none"
            stroke="url(#trust-instagram)"
            strokeWidth="5"
          />
          <circle
            cx="34.5"
            cy="13.5"
            r="3"
            fill="url(#trust-instagram)"
          />
        </svg>
      );

    case "Meta":
      return (
        <svg
          viewBox="0 0 58 40"
          className="h-5 w-7 shrink-0 sm:h-8 sm:w-10"
          aria-hidden="true"
        >
          <path
            d="M6 27C11 13 16 7 23 7c9 0 19 26 27 26 5 0 5-9 2-16C49 9 44 7 40 7c-8 0-17 26-26 26C8 33 4 30 6 27Z"
            fill="none"
            stroke="#1877F2"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "YouTube":
      return (
        <svg
          viewBox="0 0 54 40"
          className="h-5 w-7 shrink-0 sm:h-8 sm:w-10"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="6"
            width="48"
            height="28"
            rx="8"
            fill="#FF0033"
          />
          <path
            d="M23 13.5 36 20 23 26.5Z"
            fill="#fff"
          />
        </svg>
      );

    case "LinkedIn":
      return (
        <svg
          viewBox="0 0 42 42"
          className="h-5 w-5 shrink-0 sm:h-8 sm:w-8"
          aria-hidden="true"
        >
          <rect
            width="42"
            height="42"
            rx="5"
            fill="#0A66C2"
          />
          <circle
            cx="10.6"
            cy="11"
            r="3.2"
            fill="#fff"
          />
          <rect
            x="7.6"
            y="17"
            width="6"
            height="18"
            fill="#fff"
          />
          <path
            d="M19 17h5.7v2.5c1.3-2 3.3-3 6-3 5 0 6.5 3.3 6.5 8V35h-6v-9.5c0-2.5-.5-4-2.8-4-2.1 0-3.4 1.4-3.4 4V35h-6Z"
            fill="#fff"
          />
        </svg>
      );
  }
}

/* =========================================
   SUPPORTED PLATFORMS STRIP
========================================= */

function PlatformsStrip() {
  const platforms = [
    "Instagram",
    "Meta",
    "YouTube",
    "LinkedIn",
  ] as const;

  return (
    <div
      className="
        relative z-10 mx-auto mt-4 max-w-[1340px]
        rounded-card border border-brand-soft/60
        bg-white px-4 py-4
        shadow-card
        sm:px-5 sm:py-4
        lg:mt-5 lg:rounded-full lg:px-6 lg:py-3
      "
    >
      <div
        className="
          grid items-center gap-3
          lg:grid-cols-[minmax(185px,1fr)_minmax(0,3.2fr)]
          lg:gap-6
        "
      >
        <div
          className="
            flex items-center justify-center gap-2.5
            text-center
            lg:justify-start lg:border-r
            lg:border-border
            lg:pr-4 lg:text-left
          "
        >
          <span
            aria-hidden="true"
            className="text-[24px] text-secondary"
          >
            ❧
          </span>

          <h3
            className="
              text-[15px] font-semibold
              leading-tight text-primary
              sm:text-[16px] lg:text-[17px]
            "
          >
            Platforms We Support
          </h3>
        </div>

        <ul
          className="
            grid grid-cols-2
            gap-x-2 gap-y-3
            min-[390px]:grid-cols-4 min-[390px]:gap-x-1
            sm:gap-3
          "
        >
          {platforms.map((name) => (
            <li
              key={name}
              className="
                flex min-w-0 items-center
                justify-center gap-1.5
                border-border
                min-[390px]:border-l
                min-[390px]:first:border-l-0
                sm:gap-2
              "
            >
              <BrandLogo name={name} />

              <span
                className="
                  text-[11px] font-semibold
                  text-primary
                  min-[390px]:text-[10.5px]
                  sm:text-[13px]
                  xl:text-[16px]
                "
              >
                {name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* =========================================
   MAIN TRUST SECTION
========================================= */

export function TrustSection() {
  return (
    <section
      id="trust"
      aria-labelledby="trust-title"
      className="
        relative isolate overflow-hidden
        bg-white py-12
        text-primary
        sm:py-14 lg:py-14
      "
    >
      <div
        className="
          relative z-10 mx-auto
          max-w-[1840px]
          px-5
          sm:px-8
          xl:px-12 2xl:px-14
        "
      >
        {/* Main grid */}
        <div
          className="
            grid items-center gap-7
            lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.32fr)]
            lg:gap-9
            2xl:gap-11
          "
        >
          {/* Left content */}
          <div className="min-w-0 text-center lg:text-left">
            <div
              className="
                flex items-center justify-center
                gap-2.5 text-secondary
                lg:justify-start
              "
            >
              <span
                aria-hidden="true"
                  className="hidden h-px w-6 bg-secondary sm:block"
              />

              <ShieldPlus
                aria-hidden="true"
                className="h-7 w-7 shrink-0 sm:h-8 sm:w-8"
                strokeWidth={1.75}
              />

              <span
                className="
                  text-[11px] font-semibold
                  uppercase tracking-[.18em]
                  sm:text-xs 2xl:text-sm
                "
              >
                Trust &amp; Transparency
              </span>

              <span
                aria-hidden="true"
                  className="hidden h-px w-6 bg-secondary sm:block"
              />
            </div>

            {/* Main heading */}
            <h2
              id="trust-title"
              className="
                mt-3.5                 font-display
                text-[clamp(1.75rem,2.9vw,2.45rem)]
                font-bold leading-[1.05]
                tracking-[-.04em]
                2xl:text-[clamp(2.25rem,2.9vw,2.85rem)]
              "
            >
              Built on Trust,
                <span className="mt-1 block text-secondary">
                Always in Your{" "}
                <span className="relative inline-block whitespace-nowrap">
                  Control.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 170 15"
                    preserveAspectRatio="none"
                    className="
                      absolute -bottom-2 left-0
                      h-[10px] w-full
                    "
                  >
                    <path
                      d="M3 11 Q82 -3 168 10"
                      fill="none"
                      stroke="#006D77"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </span>
            </h2>

            <p
              className="
                mx-auto mt-3.5 max-w-[520px]
                text-[14px] leading-[1.7]
                text-text-secondary
                sm:text-[15px]
                lg:mx-0 xl:text-[16px]
              "
            >
              We work as your creative and digital partner —
              with transparent workflows, doctor-led content
              approvals and control of your own accounts.
            </p>
          </div>

          {/* Four trust cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {trustItems.map((item) => {
              const Icon = trustIcons[item.icon];

              return (
                <article
                  key={item.id}
                  className="
                    flex min-h-[148px] min-w-0 flex-col gap-1.5
                    rounded-card border border-border
                    bg-white px-3.5 py-3
                    shadow-card
                    sm:min-h-[112px] sm:flex-row sm:items-center sm:gap-3.5
                    sm:px-4 sm:py-3
                  "
                >
                  <span
                    className="
                      flex h-10 w-10 shrink-0
                      items-center justify-center
                      rounded-xl bg-brand-background
                      text-secondary
                      sm:h-[54px] sm:w-[54px] sm:rounded-card
                    "
                  >
                    <Icon
                      aria-hidden="true"
                      className="h-6 w-6 sm:h-8 sm:w-8"
                      strokeWidth={1.8}
                    />
                  </span>

                  {/* Vertical divider */}
                  <span
                    aria-hidden="true"
                    className="
                      hidden h-[52px] w-px shrink-0
                      bg-border sm:block
                    "
                  />

                  <div className="min-w-0">
                    <h3
                      className="
                        text-[14px] font-semibold
                        leading-[1.15]
                        tracking-[-.025em]
                        text-primary
                        sm:text-[16px]
                        2xl:text-[18px]
                      "
                    >
                      {item.title}
                    </h3>

                    <p
                      className="
                        mt-1 text-[12px]
                        leading-[1.5]
                        text-text-secondary
                        sm:text-[13.5px]
                        2xl:text-[15px]
                      "
                    >
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom platforms strip */}
        <PlatformsStrip />
      </div>
    </section>
  );
}
