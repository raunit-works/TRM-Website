
import {
  ArrowRight,
  Users,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

import { siteConfig } from '@/data/site';

// --------------------------------------------------
// BENEFITS
// --------------------------------------------------

const benefitItems = [
  {
    icon: Users,
    title: 'Be Discoverable',
    description: 'by the Right Audience',
  },
  {
    icon: ShieldCheck,
    title: 'Build Trust',
    description: 'with Quality Content',
  },
  {
    icon: TrendingUp,
    title: 'Create Practice',
    description: 'Growth',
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

      <circle
        cx="35"
        cy="13"
        r="2.7"
        fill="#D300C5"
      />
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
      <rect
        x="3"
        y="9"
        width="42"
        height="30"
        rx="8"
        fill="#FF0000"
      />

      <path
        d="M20 16.5L32 24L20 31.5V16.5Z"
        fill="white"
      />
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
      <rect
        x="4"
        y="4"
        width="40"
        height="40"
        rx="6"
        fill="#0A66C2"
      />

      <circle
        cx="14"
        cy="15"
        r="3"
        fill="white"
      />

      <path
        d="M11 20H17V37H11V20ZM21 20H27V22.4C28.2 20.7 30.1 19.5 32.7 19.5C37.5 19.5 38 23 38 27V37H32V28.3C32 26.2 31.9 23.7 29.2 23.7C26.5 23.7 26 25.9 26 28.1V37H21V20Z"
        fill="white"
      />
    </svg>
  );
}

function WhatsAppBusinessBrandIcon({
  className,
}: BrandIconProps) {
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
  { name: 'Instagram', icon: InstagramBrandIcon },
  { name: 'Meta', icon: MetaBrandIcon },
  { name: 'YouTube', icon: YouTubeBrandIcon },
  { name: 'LinkedIn', icon: LinkedInBrandIcon },
  { name: 'WhatsApp Business', icon: WhatsAppBusinessBrandIcon },
];

// --------------------------------------------------
// MAIN SECTION
// --------------------------------------------------

export function PlatformsCTASection() {
  const consultationHref =
    siteConfig.cta.reviewHref || '#contact';

  return (
    <section
      id="contact"
      className="w-full bg-white py-8 sm:py-10 xl:py-14"
    >
      {/* Wider responsive wrapper */}
      <div
        className="
          mx-auto w-full max-w-[1560px]
          px-4 sm:px-6 xl:px-8
        "
      >
        <div
          className="
            relative isolate overflow-hidden
            rounded-[26px]
            border border-[#E5EDE3]
            bg-white
            shadow-[0_8px_35px_rgba(20,50,20,0.055)]
            sm:rounded-[30px]
            2xl:min-h-[390px]
          "
        >
          {/* Background accents */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-24 -top-32 z-0
              h-80 w-80 rounded-full
              bg-[#D8EEDC]/70 blur-3xl
            "
          />

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -bottom-32 -left-24 z-0
              h-80 w-80 rounded-full
              bg-[#C8EBD3]/60 blur-3xl
            "
          />

          {/* MAIN RESPONSIVE GRID */}

          <div
            className="
              relative z-10 grid
              grid-cols-1 items-stretch

              lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]

              2xl:grid-cols-[
                minmax(0,1.12fr)
                _minmax(0,1.36fr)
                _minmax(0,1.08fr)
              ]
            "
          >

            {/* ================================== */}
            {/* LEFT: MAIN HEADLINE */}
            {/* ================================== */}

            <div
              className="
                flex min-w-0 flex-col
                justify-center
                border-b border-[#DDE6DA]
                px-6 py-9

                sm:px-8 sm:py-10

                lg:border-b-0 lg:border-r

                2xl:px-10 2xl:py-12
              "
            >

              {/* Section label */}

              <div
                className="
                  mx-auto flex w-full
                  items-center justify-center gap-3

                  lg:mx-0 lg:justify-start
                "
              >
                <span className="h-[2px] w-8 shrink-0 bg-[#34751B]" />

                <p
                  className="
                    whitespace-nowrap
                    text-[11px] font-bold
                    uppercase tracking-[0.18em]
                    text-[#34751B]
                    sm:text-sm
                  "
                >
                  Go Multi-Platform
                </p>

                <span className="h-[2px] w-8 shrink-0 bg-[#34751B]" />
              </div>

              {/* Main heading */}

              <h2
                className="
                  mt-5 w-full
                  text-center
                  text-[clamp(2.1rem,5vw,3rem)]
                  font-extrabold
                  leading-[1.07]
                  tracking-[-0.055em]
                  text-[#10263E]

                  lg:text-left
                  lg:text-[clamp(2.15rem,3.4vw,3rem)]

                  2xl:text-[clamp(2.25rem,2.45vw,3rem)]
                "
              >
                <span className="block">
                  Let’s Build Your
                </span>

                <span className="block">
                  Digital Presence
                </span>

                <span className="block text-[#34751B]">
                  Across Platforms.
                </span>
              </h2>

              {/* Green underline */}

              <div
                className="
                  mt-5 flex justify-center
                  lg:justify-end
                "
              >
                <div
                  className="
                    h-[5px] w-[58%]
                    -rotate-2 rounded-full
                    bg-gradient-to-r
                    from-[#34751B] to-[#48B52A]
                  "
                />
              </div>
            </div>

            {/* ================================== */}
            {/* CENTER: BENEFITS */}
            {/* ================================== */}

            <div
              className="
                min-w-0
                border-b border-[#DDE6DA]
                px-5 py-8

                sm:px-7 sm:py-10

                lg:border-b-0

                2xl:px-7 2xl:py-10
              "
            >

              {/* Full-height centered benefit grid */}

              <div
                className="
                  grid h-full
                  grid-cols-1
                  content-center
                  gap-5

                  sm:grid-cols-3
                  sm:items-center
                  sm:gap-4

                  lg:gap-3

                  2xl:gap-5
                "
              >
                {benefitItems.map(
                  ({ icon: Icon, title, description }) => (
                    <div
                      key={title}
                      className="
                        flex min-w-0
                        items-center gap-4
                        text-left

                        sm:flex-col
                        sm:justify-center
                        sm:gap-3
                        sm:text-center
                      "
                    >

                      {/* Icon */}

                      <div
                        className="
                          flex h-[60px] w-[60px]
                          shrink-0 items-center justify-center
                          rounded-[19px]

                          bg-gradient-to-br
                          from-[#F1F8F0]
                          to-[#E3F3E3]

                          text-[#34751B]

                          shadow-[0_5px_16px_rgba(52,117,27,0.07)]

                          sm:h-[72px] sm:w-[72px]

                          2xl:h-[82px] 2xl:w-[82px]
                        "
                      >
                        <Icon
                          className="
                            h-8 w-8
                            2xl:h-9 2xl:w-9
                          "
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                      </div>

                      {/* Text */}

                      <div className="min-w-0 sm:mt-1">
                        <h3
                          className="
                            text-base font-bold
                            leading-snug
                            tracking-[-0.035em]
                            text-[#10263E]

                            sm:text-[16px]
                            2xl:text-[18px]
                          "
                        >
                          {title}
                        </h3>

                        <p
                          className="
                            mt-1
                            text-[13px]
                            leading-relaxed
                            tracking-[-0.02em]
                            text-[#263A50]

                            sm:text-[14px]
                            2xl:text-[15px]
                          "
                        >
                          {description}
                        </p>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* ================================== */}
            {/* RIGHT: PLATFORMS + CTA */}
            {/* ================================== */}

            <div
              className="
                flex min-w-0
                flex-col
                justify-center
                gap-6

                px-5 py-8

                sm:px-8 sm:py-10

                lg:col-span-2
                lg:flex-row
                lg:items-center
                lg:justify-between
                lg:gap-8
                lg:border-t
                lg:border-[#DDE6DA]

                2xl:col-span-1
                2xl:flex-col
                2xl:items-stretch
                2xl:justify-center
                2xl:border-l
                2xl:border-t-0
                2xl:px-8
              "
            >

              {/* Platform icons */}

              <div
                className="
                  grid w-full
                  grid-cols-5
                  items-center
                  gap-2

                  lg:min-w-0
                  lg:flex-1
                  lg:gap-3

                  2xl:flex-none
                "
              >
                {platformItems.map(({ name, icon: Icon }) => (
                  <div
                    key={name}
                    role="img"
                    aria-label={name}
                    title={name}
                    className="
                      mx-auto flex
                      aspect-square w-full
                      max-w-[76px]
                      items-center justify-center

                      rounded-[15px]
                      border border-[#F0F3EF]
                      bg-white

                      shadow-[0_5px_15px_rgba(20,50,20,0.06)]

                      transition duration-200
                      hover:-translate-y-1
                      hover:shadow-[0_8px_20px_rgba(20,50,20,0.10)]

                      sm:rounded-[20px]
                    "
                  >
                    <Icon
                      className="
                        h-8 w-8
                        sm:h-10 sm:w-10
                        2xl:h-11 2xl:w-11
                      "
                    />
                  </div>
                ))}
              </div>

              {/* Consultation button */}

              <a
                href={consultationHref}
                className="
                  group
                  mt-1
                  inline-flex
                  min-h-[62px]
                  w-full
                  items-center
                  justify-center
                  gap-3

                  rounded-full
                  bg-[#34751B]

                  px-5 py-4
                  text-center
                  text-base font-semibold
                  tracking-[-0.02em]
                  text-white

                  shadow-[0_5px_16px_rgba(52,117,27,0.14)]

                  transition duration-200
                  hover:bg-[#285C14]
                  hover:shadow-[0_8px_22px_rgba(52,117,27,0.20)]

                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#34751B]
                  focus-visible:ring-offset-2

                  sm:min-h-[68px]
                  sm:text-xl

                  lg:mt-0
                  lg:w-[35%]
                  lg:flex-none
                  lg:text-lg

                  2xl:mt-7
                  2xl:w-full
                "
              >
                <span>
                  Book a Consultation
                </span>

                <ArrowRight
                  size={24}
                  strokeWidth={2}
                  className="
                    shrink-0
                    transition-transform
                    duration-200
                    group-hover:translate-x-1
                  "
                  aria-hidden="true"
                />
              </a>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
