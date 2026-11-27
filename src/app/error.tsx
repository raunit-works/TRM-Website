'use client';

import Link from 'next/link';

type ErrorBoundaryProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ reset }: ErrorBoundaryProps) {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-center justify-center px-5 py-20 text-center md:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
        Something went wrong
      </p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.05em] text-primary sm:text-5xl">
        We could not load this page.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-text-muted">
        Please try again. If the problem continues, contact Talkreach Media directly using the details in the footer.
      </p>
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-secondary px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#00565E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-secondary px-7 py-3 text-sm font-bold text-secondary transition-colors hover:bg-brand-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
        >
          Return to home
        </Link>
      </div>
    </section>
  );
}
