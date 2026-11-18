import {
  Search,
  ClipboardList,
  Layers3,
  Rocket,
  ChartNoAxesCombined,
  ChevronRight,
} from "lucide-react";
import type { ProcessItem } from "@/types";

const stepIcons: Record<ProcessItem["icon"], React.ComponentType<{ className?: string }>> = {
  discover: Search,
  plan: ClipboardList,
  create: Layers3,
  publish: Rocket,
  measure: ChartNoAxesCombined,
};

interface ProcessStepCardProps {
  step: ProcessItem;
  isLast?: boolean;
}

export function ProcessStepCard({ step, isLast }: ProcessStepCardProps) {
  const Icon = stepIcons[step.icon] || Search;

  return (
    <article
      className="
        relative flex flex-col gap-4
        rounded-[22px]
        border border-line-border
        bg-white
        p-6 sm:p-8
        min-w-0
        transition-colors duration-200
        hover:border-green/50
      "
    >
      {/* Number badge */}
      <div className="
        flex h-10 w-10 shrink-0
        items-center justify-center rounded-full
        border border-green/20
        bg-green/10
        text-[13px] font-bold
        text-green
      ">
        {step.step}
      </div>

      {/* Icon */}
      <div className="
        flex h-12 w-12 shrink-0
        items-center justify-center rounded-full
        border border-line-border
        bg-mint text-teal
      ">
        <Icon className="h-5 w-5 shrink-0" />
      </div>

      <h3 className="
        text-[18px] font-bold
        leading-[1.25]
        tracking-[-0.01em] text-navy
      ">
        {step.title}
      </h3>

      <p className="
        text-[15px] leading-[1.55]
        text-body-text
      ">
        {step.description}
      </p>

      {!isLast && (
        <div className="mt-2 flex items-end justify-between gap-2">
          <ChevronRight
            aria-hidden="true"
            size={14}
            strokeWidth={2}
            className="shrink-0 text-green/40 transition-colors hover:text-green"
          />
        </div>
      )}
    </article>
  );
}
