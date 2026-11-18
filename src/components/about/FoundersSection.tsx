import { founders } from "@/data/about";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FounderCard } from "@/components/ui/FounderCard";

export function FoundersSection() {
  return (
    <section className="relative isolate overflow-hidden">
      <Container>
        <SectionHeading
          eyebrow="Meet the founders"
          heading="The People Behind Talkreach Media."
          description="Meet the people responsible for planning, producing and managing your professional content."
          align="center"
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {founders.map((founder) => (
            <FounderCard key={founder.id} founder={founder} />
          ))}
        </div>
      </Container>
    </section>
  );
}