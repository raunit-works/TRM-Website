import { Clock } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { timelineContent } from "@/data/processPage";

export function ProcessTimeline() {
  return (
    <section
      id="process-timeline"
      className="bg-white py-10 sm:py-12 lg:py-16 xl:py-20"
    >
      <Container>
        <div className="
          grid gap-8
          md:grid-cols-2 md:gap-6
          lg:grid-cols-[1fr_1.45fr]
          lg:gap-14
          items-start
        ">
          {/* LEFT: INTRODUCTORY CONTENT */}
          <div className="min-w-0 flex flex-col justify-center lg:pr-12">
            <p className="
              text-[11px] font-semibold uppercase
              tracking-[0.065em] text-navy
              mb-4
            ">
              OUR PROCESS
            </p>

            <h2 className="
              text-[clamp(1.75rem,3vw,2.4rem)]
              font-bold leading-[1.15]
              tracking-[-0.025em] text-navy
              mb-4
            ">
              {timelineContent.heading}
            </h2>

            <p className="
              text-[15px] leading-[1.6]
              text-body-text
              mb-8
            ">
              {timelineContent.description}
            </p>

            {/* Mint information panel with the disclaimer */}
            <div className="
              flex items-start gap-3
              rounded-[16px] border border-line-border
              bg-mint p-4 sm:p-5
            ">
              <div
                aria-hidden="true"
                className="
                  flex shrink-0 items-center justify-center
                  h-8 w-8 rounded-full bg-green text-white mt-0.5
                "
              >
                <Clock className="h-4 w-4" strokeWidth={2} />
              </div>
              <p className="
                text-[13px] leading-[1.55]
                text-body-text
              ">
                {timelineContent.disclaimer}
              </p>
            </div>
          </div>

          {/* RIGHT: VERTICAL TIMELINE */}
          <div className="relative min-w-0">
            {timelineContent.milestones.map((milestone, index) => {
              const isLast = index === timelineContent.milestones.length - 1;
              return (
                <div
                  key={milestone.week}
                  className="
                    relative z-10 flex items-start gap-3
                    mb-14
                  "
                >
                  {/* Vertical connector line between milestones */}
                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className="
                        absolute -left-[2px] top-[14px] bottom-[-28px]
                        w-[1px] bg-line-border
                      "
                    />
                  )}

                  {/* Circular icon container */}
                  <div className="
                    relative shrink-0
                    flex h-10 w-10 shrink-0
                    items-center justify-center rounded-full
                    border border-green/40
                    bg-white text-green
                    z-10 shadow-sm
                  ">
                    <Clock className="h-5 w-5" strokeWidth={2} />
                  </div>

                  <div className="min-w-0">
                    <p className="
                      text-[11px] font-bold uppercase
                      tracking-[0.12em] text-green
                    ">
                      {milestone.week}
                    </p>
                    <h3 className="
                      mt-1 text-[17px] font-bold
                      tracking-[-0.01em] text-navy
                    ">
                      {milestone.label}
                    </h3>
                    <p className="
                      mt-2 text-[14px] leading-[1.5]
                      text-body-text
                    ">
                      {milestoneDescription(milestone.week)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}

function milestoneDescription(week: string): string {
  switch (week) {
    case "Week 1":
      return "Understand your goals, audience and current presence.";
    case "Week 2":
      return "Create a tailored plan for your practice.";
    case "Weeks 3–4":
      return "Film, edit and optimise engaging content.";
    case "Weeks 5–6":
      return "Go live and track performance for continuous growth.";
    default:
      return "";
  }
}
