import {
  BarChart3,
  FileCheck,
  Lock,
  MessageCircle,
  ShieldCheck,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { trustPrinciples } from "@/data/servicePage";

const principleIcons: Record<string, LucideIcon> = {
  Target,
  ShieldCheck,
  FileCheck,
  MessageCircle,
  Lock,
  BarChart3,
};

const principleColor = (id: string) =>
  ["strategy-first", "clear-approval-workflows", "responsible-information-handling"].includes(id)
    ? "bg-svc-teal-blue/10 text-svc-green-healthcare ring-1 ring-svc-teal-blue/20"
    : "bg-svc-green-healthcare/10 text-svc-green-healthcare ring-1 ring-svc-green-healthcare/20";

export function TrustStandards() {
  return (
    <section
      id="trust-standards"
      aria-labelledby="standards-heading"
      className="relative isolate overflow-hidden bg-white py-14 text-svc-navy sm:py-16 lg:py-20"
    >
      <Container className="relative z-10">
        <div className="mb-10 grid gap-6 sm:mb-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
          <ScrollReveal staggerDelay={40}>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-svc-green-healthcare">
              Trust & standards
            </p>
            <h2
              id="standards-heading"
              className="max-w-[18ch] text-[clamp(2.1rem,4.6vw,3.3rem)] font-extrabold leading-[1.08] tracking-[-0.04em]"
            >
              Professional boundaries, built into the work
            </h2>
          </ScrollReveal>

          <ScrollReveal staggerDelay={120}>
            <p className="max-w-[44ch] text-[15px] leading-[1.7] text-svc-navy/65 sm:text-[16px]">
              No fabricated testimonials. No guaranteed outcomes. Every engagement is
              guided by clear review steps and responsible communication.
            </p>
          </ScrollReveal>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {trustPrinciples.map((principle, index) => {
            const Icon = principleIcons[principle.icon] ?? ShieldCheck;

            return (
              <ScrollReveal key={principle.id} staggerDelay={80 + index * 60}>
                <article className="group h-full rounded-[22px] border border-svc-navy/8 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.035)] transition-all duration-300 hover:-translate-y-0.5 hover:border-svc-teal-blue/35 hover:shadow-[0_16px_34px_rgba(15,23,42,0.06)] sm:p-7">
                  <span
                    className={[
                      "mb-4 flex h-10 w-10 items-center justify-center rounded-xl",
                      principleColor(principle.id),
                    ].join(" ")}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <h3 className="text-[16px] font-semibold leading-[1.3] tracking-[-0.015em] text-svc-navy sm:text-[17px]">
                    {principle.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.6] text-svc-navy/65 sm:text-[14.5px]">
                    {principle.description}
                  </p>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
