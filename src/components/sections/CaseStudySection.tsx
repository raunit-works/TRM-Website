import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChartNoAxesCombined,
  Circle,
  Lightbulb,
} from "lucide-react";

type ProfileSnapshot = {
  context: string;
  observations: readonly string[];
  statusLabel: string;
};

type FocusArea = {
  label: string;
  text: string;
};

export type CaseStudyData = {
  verified: boolean;
  title: string;
  summary: string;
  doctorName: string;
  specialty: string;
  before: ProfileSnapshot;
  after: ProfileSnapshot;
  focusAreas: readonly FocusArea[];
};

export const DEMO_CASE_STUDY: CaseStudyData = {
  verified: false,
  title: "Example Profile Review: What We Look For",
  summary:
    "An educational comparison showing the kinds of profile issues we review and the structure we work toward — not a client result.",
  doctorName: "Example Doctor",
  specialty: "Specialty Example",
  before: {
    context: "Common starting point",
    observations: [
      "Information is spread across channels",
      "Content topics are not planned",
      "Profile messaging is unclear",
    ],
    statusLabel: "Unstructured Presence",
  },
  after: {
    context: "Direction we work toward",
    observations: [
      "Clearer profile positioning",
      "Planned educational topics",
      "Content shared for doctor review",
    ],
    statusLabel: "A More Consistent Foundation",
  },
  focusAreas: [
    {
      label: "Clear Positioning",
      text: "Make it easier to understand the doctor’s specialty and approach.",
    },
    {
      label: "Planned Content",
      text: "Choose topics in advance instead of posting reactively.",
    },
    {
      label: "Careful Review",
      text: "Share drafts for clinical approval before publication.",
    },
  ],
};

function DoctorAvatar({ name }: { name: string }) {
  const initials = name
    .replace(/^Dr\.?\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full border border-border bg-brand-background text-xl font-bold text-text-muted sm:h-[78px] sm:w-[78px]">
      {initials}
    </div>
  );
}

function ProfileCard({
  snapshot,
  person,
  specialty,
  after,
}: {
  snapshot: ProfileSnapshot;
  person: string;
  specialty: string;
  after: boolean;
}) {
  return (
    <article className="flex h-full min-w-0 flex-col rounded-panel border border-border bg-white p-[9px] shadow-card">
      <div
        className={[
          "flex min-h-[48px] items-center justify-between rounded-t-[16px] px-4 py-3 sm:px-5",
          after ? "bg-brand-soft-light" : "bg-brand-background",
        ].join(" ")}
      >
        <h3 className="text-[17px] font-bold tracking-[-0.03em] text-primary sm:text-[20px]">
          {after ? "After (Example Approach)" : "Before"}
        </h3>
        {after ? (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary">
            <Check aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={3} />
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-4 sm:px-4 sm:pb-4 sm:pt-5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <DoctorAvatar name={person} />
          <div className="min-w-0 flex-1 border-l border-[#E3E9EC] pl-3 sm:pl-4">
            <p className="text-[13px] font-semibold text-secondary sm:text-[14px]">
              {snapshot.context}
            </p>
              <p className="mt-1 text-[11px] leading-tight text-text-muted sm:text-[12px]">
              Educational example only
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-[#EEF1F2] pt-4">
          <p className="text-[18px] font-bold leading-tight tracking-[-0.03em] text-primary sm:text-[20px]">
            {person}
          </p>
          <p className="mt-1 text-[13px] font-medium text-text-secondary sm:text-[14px]">
            {specialty}
          </p>
        </div>

        <ul className="mt-4 space-y-2.5">
          {snapshot.observations.map((observation) => (
            <li key={observation} className="flex items-start gap-2.5 text-[13px] leading-[1.45] text-text-secondary sm:text-[14px]">
              {after ? (
                <span className="mt-[1px] flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border-2 border-secondary text-secondary">
                  <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                </span>
              ) : (
                <Circle aria-hidden="true" className="mt-[2px] h-[16px] w-[16px] shrink-0 text-[#778797]" strokeWidth={2.2} />
              )}
              <span>{observation}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-5">
          <div
            className={[
              "flex min-h-[42px] items-center justify-center rounded-full px-3 py-2.5 text-center text-[12px] font-bold sm:text-[13px]",
              after
                ? "bg-secondary text-white"
                : "border border-border bg-white text-text-muted",
            ].join(" ")}
          >
            {snapshot.statusLabel}
          </div>
        </div>
      </div>
    </article>
  );
}

function FocusOverview({ areas }: { areas: readonly FocusArea[] }) {
  return (
    <article
      id="case-study-focus"
      className="min-w-0 rounded-panel border border-border bg-white p-4 shadow-card sm:p-5 lg:col-span-2 xl:col-span-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[19px] font-bold tracking-[-0.03em] text-primary sm:text-[21px]">
          What This Example Shows
        </h3>
        <span className="rounded-full bg-brand-background px-2.5 py-1 text-[10px] font-semibold text-text-muted">
          Educational
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {areas.map((area) => (
          <div
            key={area.label}
            className="flex min-w-0 items-start gap-3 rounded-2xl bg-brand-background px-3 py-3 sm:px-3.5"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft-light text-secondary">
              <Lightbulb aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-primary">{area.label}</p>
              <p className="mt-0.5 text-[12px] leading-[1.45] text-text-secondary">{area.text}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-4 text-text-muted">
        This is not a client result or a performance claim.
      </p>
    </article>
  );
}

export function CaseStudySection({
  data = DEMO_CASE_STUDY,
}: {
  data?: CaseStudyData;
}) {
  const { verified } = data;
  return (
    <section
      id="case-studies"
      aria-labelledby="case-study-heading"
      className="relative isolate overflow-hidden bg-white py-12 text-primary lg:py-14"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1840px] px-4 sm:px-7 lg:px-10 xl:px-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            <span className="hidden h-[62px] w-[62px] shrink-0 items-center justify-center border-r border-border pr-4 text-secondary sm:flex">
              <ChartNoAxesCombined className="h-9 w-9" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-secondary sm:text-[11px]">
                {verified ? "Client Case Study" : "Illustrative Example · Demo Only"}
              </p>
              <h2
                id="case-study-heading"
                className="mt-1 text-[clamp(1.5rem,3vw,2.2rem)] font-bold leading-[1.16] tracking-[-0.04em] text-primary"
              >
                {data.title}
              </h2>
              <p className="mt-2 max-w-3xl text-[13px] leading-[1.6] text-text-secondary sm:text-[15px]">
                {data.summary}
              </p>
            </div>
          </div>
          <Link
            href="#case-study-focus"
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-3 self-start rounded-full border border-brand-soft/60 bg-white px-5 py-2.5 text-[13px] font-semibold text-secondary shadow-card transition-colors duration-fast hover:bg-brand-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 sm:w-auto sm:text-[14px] lg:self-center"
          >
            View Focus Areas
            <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" />
          </Link>
        </div>

        <div className="mt-7 grid min-w-0 grid-cols-1 gap-4 sm:mt-9 sm:gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.56fr)] xl:gap-6">
          <div className="relative min-w-0">
            <ProfileCard
              snapshot={data.before}
              person={data.doctorName}
              specialty={data.specialty}
              after={false}
            />
            <span aria-hidden="true" className="absolute -right-[31px] top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-brand-soft-light text-secondary lg:flex">
              <ArrowRight className="h-6 w-6" strokeWidth={2.7} />
            </span>
          </div>

          <span aria-hidden="true" className="-my-1 flex justify-center lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft-light text-secondary">
              <ArrowDown className="h-6 w-6" strokeWidth={2.7} />
            </span>
          </span>

          <ProfileCard
            snapshot={data.after}
            person={data.doctorName}
            specialty={data.specialty}
            after
          />

          <FocusOverview areas={data.focusAreas} />
        </div>
      </div>
    </section>
  );
}
