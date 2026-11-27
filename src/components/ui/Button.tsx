import type { ReactNode } from 'react';

export function Button({
  children,
  href,
  variant = 'primary',
  className = '',
  icon,
  disabled = false,
}: {
  children: ReactNode;
  href?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  const baseClass =
    'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-[background-color,box-shadow,color,transform] duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-disabled/25 disabled:text-text-muted disabled:opacity-100';

  const variantClasses = {
    primary: 'bg-secondary text-white shadow-[0_10px_24px_-12px_rgba(0,109,119,0.6)] hover:bg-secondary-hover hover:shadow-[0_14px_30px_-12px_rgba(0,109,119,0.7)] active:translate-y-px',
    secondary: 'bg-white text-primary ring-1 ring-border hover:bg-brand-background hover:text-secondary',
    outline: 'border border-white/30 bg-transparent text-white hover:bg-white/10',
  };

  const content = (
    <>
      {icon ? <span className="inline-flex items-center">{icon}</span> : null}
      <span>{children}</span>
    </>
  );

  if (href) {
    return (
      <a
        href={disabled ? undefined : href}
        aria-disabled={disabled}
        className={`${baseClass} ${variantClasses[variant]} ${className}`}
        onClick={disabled ? (event) => event.preventDefault() : undefined}
      >
        {content}
      </a>
    );
  }

  return (
    <button type="button" className={`${baseClass} ${variantClasses[variant]} ${className}`} disabled={disabled}>
      {content}
    </button>
  );
}
