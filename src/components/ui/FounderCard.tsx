import type { FounderItem } from '@/types';

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();
}

export function FounderCard({
  founder,
  headingLevel = "h3",
}: {
  founder: FounderItem;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;

  return (
    <article className="overflow-hidden rounded-card border border-border bg-white shadow-card transition-shadow duration-fast hover:shadow-panel">
      <div className="relative flex h-[200px] w-full items-center justify-center overflow-hidden bg-[linear-gradient(145deg,#F5F7F2_0%,#798C35_48%,#E8EDDA_100%)] sm:h-[220px] lg:h-[260px]">
        <span
          aria-hidden="true"
          className="flex h-[104px] w-[104px] items-center justify-center rounded-full border border-white/70 bg-white/55 text-[40px] font-bold tracking-[-0.05em] text-primary shadow-[0_12px_30px_rgba(11,41,66,0.14)]"
        >
          {getInitials(founder.name)}
        </span>
      </div>
      <div className="p-6 md:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">Founding team</p>
        <Heading className="mt-3 text-[22px] font-bold tracking-[-0.03em] text-primary">{founder.name}</Heading>
        <p className="mt-2 text-sm font-medium text-secondary">{founder.role}</p>
        <p className="mt-4 text-[15px] leading-[1.7] text-text-secondary">{founder.introduction}</p>
        <ul className="mt-5 space-y-2 text-sm text-text">
          {founder.responsibilities.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 rounded-full bg-secondary" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
