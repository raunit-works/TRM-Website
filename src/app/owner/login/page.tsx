import { redirect } from 'next/navigation';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerLoginForm } from '@/components/owner/OwnerLoginForm.tsx';
import { safeOwnerNextPath } from '@/server/owner/session-security.ts';
import { readOwnerSession } from '@/server/owner/session.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const reasonMessages: Record<string, string> = {
  session_required: 'Sign in with the authorised owner account to continue.',
  session_expired: 'Your session expired. Please sign in again.',
  signed_out: 'You have been signed out.',
  unauthorized: 'Your session could not be authorised. Please sign in again.',
};

export default async function OwnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = safeOwnerNextPath(params.next ?? '/owner');

  try {
    const session = await readOwnerSession({ requireAal2: true, allowRefresh: false });
    if (session.status === 'authorized') redirect('/owner');
  } catch {}

  return (
    <main className="py-14 md:py-20">
      <Container className="max-w-[560px]">
        <div className="rounded-panel border border-border bg-white p-7 shadow-card md:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Owner access</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-primary md:text-4xl">
            Sign in to the private workspace
          </h1>
          <p className="mt-4 text-sm leading-6 text-text-secondary">
            {reasonMessages[params.reason ?? ''] ??
              'Access is limited to the authorised business owner and requires multi-factor authentication.'}
          </p>
          <OwnerLoginForm next={next} />
          <p className="mt-6 text-xs leading-5 text-text-muted">
            Owner accounts are provisioned individually. There is no public registration. Never enter
            a Gmail password or share an authenticator secret with this website.
          </p>
        </div>
      </Container>
    </main>
  );
}
