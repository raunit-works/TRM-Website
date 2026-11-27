import { founders } from "@/data/about";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FounderCard } from "@/components/ui/FounderCard";

export function FoundersSection() {
  return (
    <section className="relative isolate overflow-hidden pb-8 pt-8 sm:pb-10 sm:pt-10 lg:pb-12 lg:pt-16">
      <Container>
        <SectionHeading
          as="h1"
          eyebrow="About Talkreach Media"
          heading="An emerging digital partner for doctors."
          description="Talkreach Media is an early-stage team focused on clear communication, practical planning and professional content for doctors."
          align="center"
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {founders.map((founder) => (
            <FounderCard key={founder.id} founder={founder} headingLevel="h2" />
          ))}
        </div>
      </Container>
    </section>
  );
}