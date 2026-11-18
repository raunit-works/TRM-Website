import Image from "next/image";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { consultationOverviewContent } from "@/data/processPage";

export function ConsultationOverview() {
  return (
    <section
      id="consultation-overview"
      className="bg-mint-bg py-10 sm:py-12 lg:py-16 xl:py-20"
    >
      <Container>
        <div className="
          grid gap-8
          md:grid-cols-2 md:gap-8
          lg:grid-cols-[1.15fr_1fr_1fr]
          lg:gap-10
          items-start
        ">
          {/* LEFT: CONSULTATION PHOTO */}
          <div className="relative min-w-0">
            <div
              className="
                relative overflow-hidden rounded-[24px]
                border border-line-border
                bg-white shadow-soft
                min-h-[300px] lg:min-h-[420px]
              "
            >
              <Image
                src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=80"
                alt="Doctor during a consultation"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 30vw"
              />
              {/* Green decorative background element */}
              <div
                aria-hidden="true"
                className="
                  pointer-events-none absolute -top-6 -left-6
                  h-32 w-32 rounded-full bg-green/20 blur-[64px]
                "
              />
            </div>

            {/* Small translucent information panel at the bottom */}
            <div className="
              mt-4 flex items-center gap-3
              rounded-[16px] border border-line-border
              bg-white/80 backdrop-blur-sm px-4 py-3
              shadow-sm
            ">
              <div
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green text-white"
              >
                <Check className="h-4 w-4" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-navy leading-tight">
                  Built around your practice
                </p>
                <p className="text-[12px] leading-tight text-body-text">
                  Your specialty, priorities and goals come first.
                </p>
              </div>
            </div>
          </div>

          {/* MIDDLE: INITIAL CONSULTATION */}
          <div className="
            flex flex-col gap-5
            rounded-[22px]
            border border-line-border
            bg-white shadow-soft
            p-6 sm:p-8
          ">
            <h3 className="
              text-[18px] font-bold
              leading-[1.25]
              tracking-[-0.01em] text-navy
              mb-3
            ">
              {consultationOverviewContent.heading}
            </h3>

            <p className="
              text-[14px] leading-[1.6]
              text-body-text
              mb-6
            ">
              {consultationOverviewContent.description}
            </p>

            <ul className="flex flex-col gap-3">
              {consultationOverviewContent.expectations.map((item, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <div className="
                    flex shrink-0 items-center justify-center
                    h-6 w-6 rounded-full
                    border border-green/40
                    bg-green/10 text-green
                    mt-0.5
                  ">
                    <Check className="h-3 w-3" strokeWidth={2} />
                  </div>
                  <span className="
                    text-[14px] leading-[1.5]
                    text-[#172C34]
                  ">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* RIGHT: KEY DELIVERABLES */}
          <div className="
            flex flex-col gap-5
            rounded-[22px]
            border border-line-border
            bg-white shadow-soft
            p-6 sm:p-8
          ">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="
                text-[18px] font-bold
                leading-[1.25]
                tracking-[-0.01em] text-navy
              ">
                {consultationOverviewContent.deliverables.heading}
              </h3>
            </div>

            <ul className="flex flex-col gap-3">
              {consultationOverviewContent.deliverables.items.map((item, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <div className="
                    flex shrink-0 items-center justify-center
                    h-6 w-6 rounded-full
                    border border-green/40
                    bg-green/10 text-green
                    mt-0.5
                  ">
                    <Check className="h-3 w-3" strokeWidth={2} />
                  </div>
                  <span className="
                    text-[14px] leading-[1.5]
                    text-[#172C34]
                  ">
                    {item}
                  </span>
                </li>
              ))}
            </ul>

            <p className="
              mt-5 text-[12px] leading-[1.5]
              text-body-text italic
            ">
              {consultationOverviewContent.deliverables.scopeNote}
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
