import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ctaContent } from "@/data/processPage";

export function ProcessCTA() {
  return (
    <section id="process-cta" className="py-10 sm:py-12 lg:py-16 xl:py-20">
      <Container>
        <div className="
          relative isolate overflow-hidden
          rounded-[28px]
          border border-line-border
          bg-gradient-to-br from-navy to-[#075F68]
          p-8 sm:p-10 lg:p-14
        ">
          {/* Restrained geometric accents */}
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute top-0 right-0
              h-48 w-64 rounded-full bg-green/10 blur-3xl
            "
          />
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute bottom-0 left-0
              h-40 w-56 rounded-full bg-teal/05 blur-2xl
            "
          />

          <div className="relative z-10 text-center">
            <h2 className="
              text-[clamp(1.75rem,3vw,2.25rem)]
              font-bold leading-[1.15]
              tracking-[-0.025em] text-white
              mb-4
            ">
              {ctaContent.heading}
            </h2>

            <p className="
              text-[15px] leading-[1.55]
              text-[#E2F2EC]
              mb-8 max-w-[520px] mx-auto
            ">
              {ctaContent.description}
            </p>

            <Link
              href={ctaContent.buttonHref}
              className="
                inline-flex min-h-[52px]
                items-center justify-center gap-2.5
                rounded-xl
                bg-white
                px-8 py-3.5
                text-[14px] font-semibold text-[#075F68]
                transition-colors duration-200
                hover:bg-mint
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-white
                focus-visible:ring-offset-2
              "
            >
              {ctaContent.buttonText}
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
