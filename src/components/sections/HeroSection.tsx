"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChartNoAxesCombined,
  Layers3,
  Monitor,
  Play,
  Target,
  UserRound,
  UsersRound,
  Video,
  type LucideIcon,
} from "lucide-react";

type HeroSectionProps = {
  posterSrc?: string;
  introVideoSrc?: string;
};

type DisplayItem = {
  label: string;
  Icon: LucideIcon;
};

const benefits: readonly DisplayItem[] = [
  { label: "Improve Visibility", Icon: Target },
  { label: "Build Credibility", Icon: UsersRound },
  { label: "Attract More Patients", Icon: ChartNoAxesCombined },
];

const services: readonly DisplayItem[] = [
  { label: "Profile Management", Icon: Monitor },
  { label: "Reels & Video Production", Icon: Video },
  { label: "Content Strategy", Icon: Layers3 },
  { label: "Practice Growth", Icon: ChartNoAxesCombined },
];

function Benefit({ label, Icon }: DisplayItem) {
  return (
    <li
      className="
        relative z-10 flex min-w-0 flex-col items-start gap-2
        px-2 py-3
        sm:flex-row sm:items-center sm:gap-3 sm:px-4
        xl:gap-4 xl:px-0 xl:py-4
      "
    >
      <span
        className="
          relative z-10 flex h-[46px] w-[46px] shrink-0
          items-center justify-center rounded-full
          border border-[#E0F5E9] bg-[#ECFFF3]
          text-[#159B27]
          shadow-[0_5px_14px_rgba(17,143,61,0.08)]
          sm:h-[56px] sm:w-[56px]
          xl:h-[64px] xl:w-[64px]
        "
      >
        <Icon
          aria-hidden="true"
          className="h-6 w-6 sm:h-7 sm:w-7 xl:h-8 xl:w-8"
          strokeWidth={2.1}
        />
      </span>

      <span
        className="
          text-[12px] font-bold leading-[1.25]
          tracking-[-0.025em] text-[#0B2234]
          sm:text-[15px] xl:text-[17px] 2xl:text-[19px]
        "
      >
        {label}
      </span>
    </li>
  );
}

function HeroMediaFallback() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[linear-gradient(135deg,#E7F5F0_0%,#D3EAE3_48%,#BFDCD4_100%)] px-6 text-center">
      <span className="flex h-[66px] w-[66px] items-center justify-center rounded-full border-[3px] border-white bg-[#075653]/90 text-white shadow-[0_5px_14px_rgba(0,0,0,0.2)] sm:h-[78px] sm:w-[78px]">
        <Play aria-hidden="true" className="ml-1 h-7 w-7 fill-current" />
      </span>
      <span className="text-sm font-semibold text-[#0B3142]">
        Doctor stories &amp; insights
      </span>
    </div>
  );
}

function ServiceTile({
  label,
  Icon,
  index,
}: DisplayItem & { index: number }) {
  return (
    <li
      className={[
        "group relative flex min-h-[92px] min-w-0 items-center gap-3",
        "px-3.5 py-4",
        "transition-colors duration-300 hover:bg-white/[0.08]",
        "sm:min-h-[112px] sm:gap-4 sm:px-6",
        "lg:gap-5 lg:px-7",
        index % 2 === 0
          ? "border-r border-white/20 lg:border-r"
          : "lg:border-r",
        index < 2
          ? "border-b border-white/20 lg:border-b-0"
          : "",
        index === 1 || index === 3 ? "border-r-0" : "",
        index === 2 ? "lg:border-r" : "",
        index === 3 ? "lg:border-r-0" : "",
      ].join(" ")}
    >
      {/* Frosted Glass Icon Pill */}
      <span
        className="
          flex h-11 w-11 shrink-0 items-center justify-center
          rounded-2xl border border-white/30 bg-white/15
          text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]
          backdrop-blur-md transition-transform duration-300
          group-hover:scale-105 group-hover:bg-white/25
          sm:h-13 sm:w-13 lg:h-14 lg:w-14
        "
      >
        <Icon
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-white sm:h-6 sm:w-6 lg:h-7 lg:w-7"
          strokeWidth={2}
        />
      </span>

      <span
        className="
          max-w-[225px] text-[13px]
          font-semibold leading-[1.25]
          tracking-[-0.03em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]
          sm:text-[17px] lg:text-[18px] 2xl:text-[20px]
        "
      >
        {label}
      </span>
    </li>
  );
}

export function HeroSection({
  posterSrc = "/images/reels/demo-reel-1.webp",
  introVideoSrc,
}: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);

  const canPlayVideo = Boolean(introVideoSrc) && !videoFailed;

  async function playIntro() {
    if (!canPlayVideo || !videoRef.current) return;

    try {
      await videoRef.current.play();
    } catch {
      setVideoFailed(true);
      setIsPlaying(false);
    }
  }

  return (
    <section
      id="top"
      aria-labelledby="talkreach-hero-title"
      className="
        relative isolate overflow-hidden
        bg-white text-[#0B2234]
      "
    >
      <div
        className="
          relative z-10 mx-auto w-full max-w-[1820px]
          px-5 pb-14 pt-10
          sm:px-8 sm:pb-16 sm:pt-14
          lg:px-10 lg:pt-16
          xl:px-12 xl:pb-[78px]
          2xl:px-16
        "
      >
        {/* Main responsive layout */}
        <div
          className="
            grid min-w-0 items-center gap-8
            lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]
            lg:gap-x-9 lg:gap-y-6
            xl:grid-cols-[minmax(0,1.02fr)_minmax(0,1.22fr)_minmax(205px,0.52fr)]
            xl:gap-x-8
            2xl:gap-x-10
          "
        >
          {/* LEFT CONTENT */}
          <div className="min-w-0 lg:pr-1">
            <div
              className="
                mb-6 inline-flex items-start gap-4
                text-[11px] font-semibold uppercase
                tracking-[0.065em] text-[#14313B]
                sm:text-[13px]
                lg:text-[12px]
                2xl:text-[14px]
              "
            >
              <span
                className="
                  relative pb-3
                  after:absolute after:bottom-0 after:left-0
                  after:h-[2px] after:w-full
                  after:bg-[#139B29]
                "
              >
                Content
              </span>

              <span aria-hidden="true" className="text-[#7BB8A2]">
                |
              </span>

              <span className="pb-3">Strategy</span>

              <span aria-hidden="true" className="text-[#7BB8A2]">
                |
              </span>

              <span
                className="
                  relative pb-3
                  after:absolute after:bottom-0 after:left-1/2
                  after:h-0 after:w-0
                  after:-translate-x-1/2
                  after:border-x-[5px] after:border-t-[5px]
                  after:border-x-transparent
                  after:border-t-[#0B5154]
                "
              >
                Visibility
              </span>
            </div>

            <h1
              id="talkreach-hero-title"
              className="
                text-[clamp(2.55rem,7.8vw,4.15rem)]
                font-extrabold leading-[1.055]
                tracking-[-0.056em] text-[#061D2D]
                lg:text-[clamp(2.7rem,4.1vw,4.2rem)]
                xl:text-[clamp(2.85rem,3.45vw,4.45rem)]
              "
            >
              Digital Growth
              <br />
              for Doctors,
              <br />
              <span className="text-[#139B25]">
                Made Simple.
              </span>
            </h1>

            <p
              className="
                mt-5 max-w-[520px]
                text-[16px] leading-[1.55] text-[#27555B]
                sm:text-[18px]
                lg:text-[17px]
                2xl:text-[21px]
              "
            >
              We help doctors build a professional,
              trustworthy, and high-performing digital
              presence.
            </p>

            {/* CTA BUTTONS */}
            <div
              className="
                mt-6 flex flex-col items-start gap-3
                sm:flex-row sm:flex-wrap sm:items-center
                lg:mt-7
              "
            >
              <Link
                href="#contact"
                className="
                  inline-flex min-h-[49px] w-full
                  items-center justify-center gap-2
                  rounded-full bg-[#0AA522]
                  px-5 py-3 text-center
                  text-[13px] font-bold text-white
                  shadow-[0_5px_15px_rgba(15,143,41,0.18)]
                  transition-colors hover:bg-[#087D1C]
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-[#126A32]
                  sm:w-auto sm:text-[14px]
                  2xl:text-[15px]
                "
              >
                <UserRound
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                />
                Request a Profile Review
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                />
              </Link>

              {canPlayVideo ? (
                <button
                  type="button"
                  onClick={playIntro}
                  className="
                    inline-flex min-h-[49px] w-full
                    items-center justify-center gap-2
                    rounded-full border border-[#E0EEE8]
                    bg-white px-5 py-3
                    text-[13px] font-semibold text-[#0C2435]
                    shadow-[0_4px_12px_rgba(30,88,65,0.08)]
                    transition-colors hover:bg-[#EFFAF2]
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-offset-4
                    focus-visible:outline-[#126A32]
                    sm:w-auto sm:text-[14px]
                    2xl:text-[15px]
                  "
                >
                  <Play
                    aria-hidden="true"
                    className="h-4 w-4 fill-current"
                  />
                  Watch Intro (1 min)
                </button>
              ) : (
                <Link
                  href="#reels"
                  className="
                    inline-flex min-h-[49px] w-full
                    items-center justify-center gap-2
                    rounded-full border border-[#E0EEE8]
                    bg-white px-5 py-3
                    text-[13px] font-semibold text-[#0C2435]
                    shadow-[0_4px_12px_rgba(30,88,65,0.08)]
                    transition-colors hover:bg-[#EFFAF2]
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-offset-4
                    focus-visible:outline-[#126A32]
                    sm:w-auto sm:text-[14px]
                    2xl:text-[15px]
                  "
                >
                  <Play
                    aria-hidden="true"
                    className="h-4 w-4 fill-current"
                  />
                  See Doctor Reels
                </Link>
              )}
            </div>
          </div>

          {/* CENTER VIDEO / IMAGE */}
          <div className="relative min-w-0">
            <div
              className="
                relative aspect-[16/10] w-full
                overflow-hidden rounded-[23px]
                border-[3px] border-white bg-[#CEE3E4]
                shadow-[0_0_0_1px_rgba(88,222,174,0.15),0_0_27px_rgba(46,227,160,0.34),0_15px_33px_rgba(6,78,58,0.1)]
                sm:rounded-[28px]
              "
            >
              {canPlayVideo ? (
                <video
                  ref={videoRef}
                  src={introVideoSrc}
                  poster={posterSrc}
                  preload="none"
                  playsInline
                  controls={isPlaying}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onError={() => {
                    setVideoFailed(true);
                    setIsPlaying(false);
                  }}
                  className="
                    absolute inset-0 h-full w-full
                    object-cover
                  "
                />
              ) : (
                <Link
                  href="#reels"
                  aria-label="Watch Talkreach Media doctor reels"
                  className="
                    group absolute inset-0 block
                    focus-visible:outline-none
                    focus-visible:ring-4
                    focus-visible:ring-inset
                    focus-visible:ring-[#0AA522]
                  "
                >
                  {mediaFailed ? (
                    <HeroMediaFallback />
                  ) : (
                    <Image
                      src={posterSrc}
                      alt="Doctor speaking in a Talkreach Media video"
                      fill
                      priority
                      sizes="(max-width: 1023px) 100vw, (max-width: 1279px) 50vw, 42vw"
                      onError={() => setMediaFailed(true)}
                      className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
                    />
                  )}

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061D2D]/35 via-transparent to-transparent"
                  />

                  <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-[#0B3142] shadow-sm">
                    Doctor stories
                  </span>
                </Link>
              )}

              {/* PLAY BUTTON */}
              {!isPlaying && canPlayVideo ? (
                <button
                  type="button"
                  onClick={playIntro}
                  aria-label="Play Talkreach Media introduction video"
                  className="
                    absolute left-1/2 top-1/2
                    flex h-[66px] w-[66px]
                    -translate-x-1/2 -translate-y-1/2
                    items-center justify-center
                    rounded-full border-[3px]
                    border-white bg-[#075653]/90
                    text-white
                    shadow-[0_5px_14px_rgba(0,0,0,0.2)]
                    transition-transform hover:scale-105
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-offset-4
                    focus-visible:outline-[#0AA522]
                    sm:h-[78px] sm:w-[78px]
                  "
                >
                  <Play
                    aria-hidden="true"
                    className="ml-1 h-7 w-7 fill-current"
                  />
                </button>
              ) : null}
            </div>
          </div>

          {/* RIGHT BENEFITS */}
          <aside
            aria-label="What our digital services aim to improve"
            className="
              min-w-0
              lg:col-span-2 xl:col-span-1
            "
          >
            <ul
              className="
                grid grid-cols-3
                divide-x divide-[#B8D7C9]
                xl:relative xl:grid-cols-1
                xl:divide-x-0 xl:divide-y-0
                xl:before:pointer-events-none
                xl:before:absolute
                xl:before:bottom-[18%]
                xl:before:left-[32px]
                xl:before:top-[18%]
                xl:before:z-0
                xl:before:w-[2px]
                xl:before:bg-[#9FDCC1]
              "
            >
              {benefits.map((benefit) => (
                <Benefit
                  key={benefit.label}
                  {...benefit}
                />
              ))}
            </ul>
          </aside>
        </div>

        {/* BOTTOM SERVICES STRIP — SINGLE FROSTED-GLASS PANEL */}
        <div className="mt-10 sm:mt-12 lg:mt-12 xl:mt-11">
          <div
            className="
              relative overflow-hidden rounded-[26px]
              border border-white/45
              bg-[linear-gradient(125deg,rgba(11,49,66,0.74)_0%,rgba(14,74,56,0.68)_50%,rgba(19,115,49,0.72)_100%)]
              shadow-[0_20px_48px_-12px_rgba(11,49,66,0.32),inset_0_1px_1px_rgba(255,255,255,0.55),inset_0_-1px_1px_rgba(255,255,255,0.15)]
              backdrop-blur-2xl backdrop-saturate-150
            "
          >
            {/* Top-to-Bottom Glass Specular Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.04)_48%,rgba(0,0,0,0.12)_100%)]"
            />

            {/* Diagonal Glass Light Reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/4 z-0 h-56 w-1/2 -rotate-12 bg-gradient-to-r from-transparent via-white/15 to-transparent blur-xl"
            />

            <ul className="relative z-10 grid grid-cols-2 lg:grid-cols-4">
              {services.map((service, index) => (
                <ServiceTile
                  key={service.label}
                  index={index}
                  {...service}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}