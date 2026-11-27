import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page Not Found | Talkreach Media',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-center justify-center px-5 py-20 text-center md:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">404</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.05em] text-primary sm:text-5xl">
        This page could not be found.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-text-muted">
        The page you requested is unavailable. You can return to the homepage or use the navigation above to find what you need.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-secondary px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[#00565E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
      >
        Return to home
      </Link>
    </section>
  );
}
