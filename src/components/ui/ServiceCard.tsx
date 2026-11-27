import type { ServiceItem } from '@/types';
import {
  ChartNoAxesCombined,
  Clapperboard,
  MessagesSquare,
  NotebookPen,
  UserRoundCog,
  type LucideIcon,
} from 'lucide-react';

const serviceIcons: Record<ServiceItem['icon'], LucideIcon> = {
  profile: UserRoundCog,
  reels: Clapperboard,
  strategy: NotebookPen,
  consultation: MessagesSquare,
};

export function ServiceCard({ item }: { item: ServiceItem }) {
  const Icon = serviceIcons[item.icon];

  return (
    <div className="group h-full rounded-card border border-border bg-white p-6 shadow-card transition-[box-shadow,transform] duration-fast hover:-translate-y-1 hover:shadow-panel">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-background text-secondary ring-1 ring-inset ring-brand-soft/40">
        <Icon size={22} strokeWidth={1.8} />
      </div>
      <h3 className="text-[20px] font-bold tracking-[-0.03em] text-primary">{item.title}</h3>
      <p className="mt-3 text-sm leading-[1.65] text-text-secondary md:text-[15px]">{item.description}</p>
      {item.href ? (
        <a href={item.href} className="mt-6 inline-flex items-center rounded-sm text-sm font-semibold text-secondary transition-colors duration-fast hover:text-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2">
          Learn more
          <span aria-hidden="true" className="ml-2">→</span>
        </a>
      ) : null}
    </div>
  );
}
