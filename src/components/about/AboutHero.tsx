"use client";

import { CheckCircle2, Compass, Clapperboard, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";

type Founder = {
  id: string;
  badge: string;
  name: string;
  role: string;
  bio: string;
  focusIcon: React.ComponentType<{ className?: string }>;
  specialties: string[];
};

const founders: Founder[] = [
  {
    id: "Raunit-verma",
    badge: "FOUNDING TEAM · 01",
    name: "Raunit Verma",
    role: "Co-Founder & Strategy Lead",
    bio: "Raunit helps doctors clarify their message, align their positioning and build a stronger online presence around trust and consistency.",
    focusIcon: Compass,
    specialties: [
      "Brand positioning",
      "Content planning",
      "Doctor communication",
    ],
  },
  {
    id: "Astik-dwivedi",
    badge: "FOUNDING TEAM · 02",
    name: "Astik Dwivedi",
    role: "Co-Founder & Production Lead",
    bio: "Astik supports the production workflow behind each reel, profile update and content plan so doctor communication remains clear and professional.",
    focusIcon: Clapperboard,
    specialties: [
      "Video production",
      "Editing workflow",
      "Publishing guidance",
    ],
  },
];

export function MeetTheFounders() {
  return (
    <section
      id="meet-the-founders"
      className="relative overflow-hidden bg-gradient-to-b from-[#F5F7F2] via-white to-white py-14 sm:py-20 lg:py-24"
    >
      {/* Subtle Ambient Background Glow */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[680px] -translate-x-1/2 rounded-full bg-mint/45 blur-3xl" />

      <Container className="relative z-10">
        {/* Section Header */}
        <div className="mx-auto mb-12 max-w-[660px] text-center sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-mint/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-teal">
            <Sparkles className="h-3.5 w-3.5" />
            <span>MEET THE FOUNDERS</span>
          </div>

          <h2 className="mt-4 text-[clamp(1.85rem,3.6vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-navy">
            The People Behind{" "}
            <span className="text-teal">Talkreach Media.</span>
          </h2>

          <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-body-text">
            Meet the people responsible for planning, producing and managing
            your professional content.
          </p>
        </div>

        {/* Founders 2-Column Grid */}
        <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
          {founders.map((founder) => {
            const FocusIcon = founder.focusIcon;
            const initials = founder.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0] || '')
              .join('')
              .toUpperCase();
            return (
              <article
                key={founder.id}
                className="group relative flex flex-col overflow-hidden rounded-[24px] border border-line-border bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-teal/35 hover:shadow-soft"
              >
                {/* Top Hover Accent Line */}
                <div className="h-1.5 w-full bg-gradient-to-r from-[#00565E] via-teal to-mint opacity-85 transition-opacity duration-300 group-hover:opacity-100" />

                {/* Portrait Container (4:5 ratio + object-top prevents head cropping) */}
                <div className="p-4 pb-0 sm:p-5 sm:pb-0">
                  <div className="relative aspect-[4/4] sm:aspect-[4/4] w-full overflow-hidden rounded-[18px] bg-mint/30">
                    <span
                      aria-hidden="true"
                      className="flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,#E8EDDA_0%,#798C35_55%,#F5F7F2_100%)] text-[84px] font-extrabold tracking-[-0.06em] text-[#006D77] transition-transform duration-500 group-hover:scale-[1.03]"
                    >
                      {initials}
                    </span>

                    {/* Subtle Bottom Scrim + Floating Role Chip */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy/45 via-navy/10 to-transparent" />

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold tracking-[0.04em] text-navy shadow-sm backdrop-blur-md">
                        <FocusIcon className="h-3.5 w-3.5 text-teal" />
                        <span>{founder.role}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-teal">
                      {founder.badge}
                    </p>

                    <h3 className="mt-1.5 text-[22px] sm:text-[24px] font-extrabold tracking-[-0.015em] text-navy">
                      {founder.name}
                    </h3>

                    <p className="mt-3 text-[14.5px] leading-[1.65] text-body-text">
                      {founder.bio}
                    </p>
                  </div>

                  {/* Core Focus Area Tags */}
                  <div className="mt-6 border-t border-line-border/80 pt-5">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-body-text/70">
                      Core Focus Areas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {founder.specialties.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1.5 rounded-full border border-teal/15 bg-mint/60 px-3 py-1 text-[12.5px] font-medium text-navy transition-colors group-hover:border-teal/30 group-hover:bg-mint"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal" />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}