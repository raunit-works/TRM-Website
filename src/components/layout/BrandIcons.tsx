type BrandIconProps = {
  className?: string;
};

export function InstagramIcon({ className }: BrandIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function YouTubeIcon({ className }: BrandIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.2 9.3 15 12l-4.8 2.7V9.3Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LinkedInIcon({ className }: BrandIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M8 10.6V16" />
      <circle cx="8" cy="7.7" r="0.9" fill="currentColor" stroke="none" />
      <path d="M12 16v-3.2a2.3 2.3 0 0 1 4.6 0V16" />
      <path d="M12 10.6V16" />
    </svg>
  );
}
