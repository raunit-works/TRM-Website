import type { ReactNode } from 'react';

export function SectionHeading({
  eyebrow,
  heading,
  description,
  align = 'left',
  action,
  as = 'h2',
}: {
  eyebrow?: string;
  heading: string;
  description?: string;
  align?: 'left' | 'center';
  action?: ReactNode;
  as?: 'h1' | 'h2';
}) {
  const alignClasses = align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl';
  const Heading = as;

  return (
    <div className={alignClasses}>
      {eyebrow ? (
        <p className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-secondary">{eyebrow}</p>
      ) : null}
      <Heading className="text-[clamp(1.65rem,3vw,2.75rem)] font-bold leading-[1.14] tracking-[-0.035em] text-primary">{heading}</Heading>
      {description ? <p className="mt-4 text-base leading-[1.7] text-text-secondary md:text-[17px]">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
