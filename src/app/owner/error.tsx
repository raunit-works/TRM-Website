"use client";

import { useEffect } from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui/Container.tsx';

export default function OwnerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('owner_workspace_error', error.digest ?? 'unknown');
  }, [error.digest]);

  return (
    <main className="py-16">
      <Container className="max-w-[700px]">
        <div role="alert" className="rounded-panel border border-error/25 bg-error-light p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-error">Private workspace</p>
          <h1 className="mt-3 font-display text-2xl font-semibold text-primary">
            This page could not be loaded securely
          </h1>
          <p className="mt-4 text-sm leading-6 text-text-secondary">
            No cached or unauthorised data is shown. Reload the page, or return to the workspace
            overview. If the problem continues, sign out and sign in again with MFA.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
            >
              Try again
            </button>
            <Link className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-primary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner">
              Workspace overview
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
