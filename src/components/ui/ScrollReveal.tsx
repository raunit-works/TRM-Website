import type { ReactNode } from 'react';

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  staggerDelay?: number;
};

export function ScrollReveal({
  children,
  className = '',
  staggerDelay,
}: ScrollRevealProps) {
  const delayStyle = staggerDelay
    ? {
        transitionDelay: `${staggerDelay}ms`,
        animationDelay: `${staggerDelay}ms`,
      }
    : undefined;

  return (
    <div
      className={['relative isolate', className].filter(Boolean).join(' ')}
      style={delayStyle}
    >
      {children}
    </div>
  );
}
