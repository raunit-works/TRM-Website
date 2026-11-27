import { redirect } from 'next/navigation';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerMfaExperience } from '@/components/owner/OwnerMfaExperience.tsx';
import { ownerCsrfToken } from '@/server/owner/authorization.ts';
import { safeOwnerNextPath, verifyOwnerContext } from '@/server/owner/session-security.ts';
import { readOwnerContextCookie, readOwnerSession } from '@/server/owner/session.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function OwnerMfaPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; next?: string }>;
}) {
  const params = await searchParams;
  let session;
  try {
    const result = await readOwnerSession({ requireAal2: false, allowRefresh: false });
    if (result.status !== 'mfa_required') redirect('/owner/login?reason=session_required');
    session = result.session;
  } catch {
    redirect('/owner/login?reason=session_required');
  }

  const context = verifyOwnerContext(await readOwnerContextCookie());
  const purpose = context?.purpose ?? (params.setup === 'required' ? 'enroll' : null);
  if (!purpose) redirect('/owner/login?reason=session_required');

  const next = safeOwnerNextPath(context?.next ?? params.next ?? '/owner');
  const csrf = ownerCsrfToken(session.accessToken);

  return (
    <main className="py-14 md:py-20">
      <Container className="max-w-[620px]">
        <div className="rounded-panel border border-border bg-white p-7 shadow-card md:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Multi-factor verification</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-primary md:text-4xl">
            {purpose === 'enroll' ? 'Set up your authenticator' : 'Confirm it is you'}
          </h1>
          <OwnerMfaExperience purpose={purpose} csrf={csrf} next={next} />
          <div className="mt-8 rounded-2xl bg-brand-sage p-5 text-sm leading-6 text-text-secondary">
            <p className="font-semibold text-primary">If you lose access</p>
            <p className="mt-2">
              Contact the business owner through a known independent channel. Recovery must be
              completed by the authorised owner through Supabase Auth; no bypass code, URL parameter
              or environment flag can restore access.
            </p>
          </div>
        </div>
      </Container>
    </main>
  );
}
