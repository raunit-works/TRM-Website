import { Search, ClipboardList, Layers, Rocket, TrendingUp } from "lucide-react";
import { Container } from "@/components/ui/Container";

// Types
type ProcessStep = {
  id: string;
  stepNumber: string;
  label: string;
  description: string;
};

// Data (directly mapping 'Our 5-Step Process')
const stepsContent: ProcessStep[] = [
  {
    id: "step-1",
    stepNumber: "01",
    label: "Understand Your Goals",
    description: "A focused discussion to understand your specialty, practice, and digital goals."
  },
  {
    id: "step-2",
    stepNumber: "02",
    label: "Profile Audit & Strategy",
    description: "Review your current presence and create a clear, tailored plan for improvement."
  },
  {
    id: "step-3",
    stepNumber: "03",
    label: "Content & Production",
    description: "Plan, create, and produce platform-ready content, including reels, posts, and videos."
  },
  {
    id: "step-4",
    stepNumber: "04",
    label: "Publish & Optimise",
    description: "Coordinate approved publishing, profile improvements, and ongoing optimisation."
  },
  {
    id: "step-5",
    stepNumber: "05",
    label: "Review & Grow",
    description: "Track relevant performance signals, share insights, and refine the strategy over time."
  }
];

const stepIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  "Understand Your Goals": Search,
  "Profile Audit & Strategy": ClipboardList,
  "Content & Production": Layers,
  "Publish & Optimise": Rocket,
  "Review & Grow": TrendingUp
};

export function ProcessSteps() {
  return (
    <section
      id="five-step-process"
      className="relative overflow-hidden bg-white py-16 sm:py-20 lg:py-24"
    >
      {/* Soft natural ambient glows in the background */}
      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-gradient-to-br from-mint/30 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute right-0 bottom-0 h-96 w-96 rounded-full bg-gradient-to-tl from-mint/20 to-transparent blur-3xl" />

      <Container className="relative z-10">
        {/* Headings */}
        <div className="mx-auto mb-14 max-w-[680px] text-center sm:mb-20">
          <span className="inline-flex items-center justify-center rounded-full border border-mint/60 bg-mint-light/40 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-dark">
            How It Works
          </span>

          <h2 className="mt-4 text-[clamp(2rem,3.5vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-navy">
            Our <span className="text-teal">5-Step</span> Process
          </h2>
          
          <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.6] text-body-text/80 max-w-xl mx-auto">
            From understanding your goals to creating a consistent, professional digital presence.
          </p>
        </div>

        {/* Process Cards Grid */}
        <div className="relative grid gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-5 lg:gap-5">
          {/* Faint connects for desktop view */}
          <div className="absolute top-[28%] left-[8%] right-[8%] hidden h-[1.5px] border-t border-dashed border-line-border/80 lg:block z-0 pointer-events-none" />

          {stepsContent.map((step, index) => {
            const Icon = stepIcons[step.label] || Search;
            return (
              <article
                key={step.id}
                className="group relative flex flex-col justify-between rounded-[24px] border border-line-border bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-teal/30 hover:shadow-soft md:p-6.5 lg:p-5 z-10"
              >
                {/* Visual Accent Top Bar */}
                <div className="absolute top-0 left-0 right-0 h-1.5 rounded-t-[24px] bg-gradient-to-r from-mint via-teal to-teal/70 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                <div>
                  {/* Badge Row */}
                  <div className="mb-6 flex items-center justify-between">
                    {/* Circle Icon */}
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-mint-light text-teal transition-transform duration-300 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    {/* Visual 01-05 ID Badge */}
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-body-text/60 group-hover:bg-teal-light group-hover:text-teal">
                      {step.stepNumber}
                    </span>
                  </div>

                  {/* Title & Desc */}
                  <h3 className="text-[17px] sm:text-[18px] font-bold tracking-tight text-navy transition-colors duration-200 group-hover:text-teal mb-3">
                    {step.label}
                  </h3>

                  <p className="text-[14px] leading-relaxed text-body-text/90 group-hover:text-body-text">
                    {step.description}
                  </p>
                </div>

                {/* Subtle Interactive Card Action (arrow indicator) */}
                <div className="mt-6 flex justify-end">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-neutral-100 text-neutral-400 opacity-60 transition-all duration-300 group-hover:border-teal/20 group-hover:bg-teal-light group-hover:text-teal group-hover:opacity-100">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4 transform transition-transform group-hover:translate-x-0.5"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}