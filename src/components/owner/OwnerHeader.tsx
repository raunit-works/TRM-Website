import Link from 'next/link';
import { Container } from '@/components/ui/Container.tsx';
import { ownerSignOut } from '@/app/owner/actions.ts';
import { ownerCsrfToken } from '@/server/owner/authorization.ts';

export function OwnerHeader({ accessToken }: { accessToken: string }) {
  const csrf = ownerCsrfToken(accessToken);

  return (
    <header className="border-b border-border bg-white">
      <Container className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Private owner workspace</p>
          <p className="font-display text-xl font-semibold text-primary">Talkreach Media</p>
        </div>
        <nav aria-label="Owner navigation" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link className="rounded-full px-4 py-2 text-primary hover:bg-brand-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner">Overview</Link>
          <Link className="rounded-full px-4 py-2 text-primary hover:bg-brand-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner/enquiries">Enquiries</Link>
          <Link className="rounded-full px-4 py-2 text-primary hover:bg-brand-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner/consultations">Consultations</Link>
          <form action={ownerSignOut}>
            <input type="hidden" name="csrf" value={csrf} />
            <button
              type="submit"
              className="rounded-full border border-border px-4 py-2 text-primary hover:bg-brand-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              Sign out
            </button>
          </form>
        </nav>
      </Container>
    </header>
  );
}
