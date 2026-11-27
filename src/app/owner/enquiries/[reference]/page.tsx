import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerHeader } from '@/components/owner/OwnerHeader.tsx';
import { requireOwnerPage } from '@/server/owner/session.ts';
import { getEnquiryDetail } from '@/server/owner/workspace.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function DetailRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="border-b border-border py-4 last:border-b-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-6 text-primary">{value || 'Not provided'}</dd>
    </div>
  );
}

export default async function OwnerEnquiryDetailPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const session = await requireOwnerPage();
  const { reference } = await params;
  if (!/^ENQ-[0-9A-F]{12}$/.test(reference)) notFound();

  let detail;
  let unavailable = false;
  try {
    detail = await getEnquiryDetail(session.client, reference);
  } catch {
    unavailable = true;
  }
  if (!unavailable && !detail) notFound();

  return (
    <>
      <OwnerHeader accessToken={session.accessToken} />
      <main className="py-10 md:py-14">
        <Container className="max-w-[900px]">
          <Link className="text-sm font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner/enquiries">
            Back to enquiries
          </Link>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Enquiry detail</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-primary md:text-4xl">{detail?.reference}</h1>

          {unavailable || !detail ? (
            <div role="alert" className="mt-8 rounded-2xl border border-error/25 bg-error-light p-6 text-sm text-error">
              This private record could not be loaded. No cached or sample data is shown.
            </div>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <section className="rounded-panel border border-border bg-white p-6 shadow-card md:p-8">
                <h2 className="font-display text-xl font-semibold text-primary">Submitted information</h2>
                <dl className="mt-4">
                  <DetailRow label="Name" value={detail.clientName} />
                  <DetailRow label="Professional role" value={detail.professionalRole} />
                  <DetailRow label="Email" value={detail.email} />
                  <DetailRow label="Phone" value={detail.phone} />
                  <DetailRow label="Clinic or organisation" value={detail.clinicName} />
                  <DetailRow label="City" value={detail.city} />
                  <DetailRow label="Services" value={detail.services.join(', ')} />
                  <DetailRow label="Requirements" value={detail.requirements} />
                  <DetailRow label="Submitted at" value={detail.submittedAt} />
                </dl>
              </section>

              <aside className="space-y-6">
                <section className="rounded-panel border border-border bg-white p-6 shadow-card">
                  <h2 className="font-display text-xl font-semibold text-primary">Record status</h2>
                  <dl className="mt-4">
                    <DetailRow label="Enquiry type" value={detail.type} />
                    <DetailRow label="Consultation" value={detail.consultationReference} />
                    <DetailRow label="Consultation status" value={detail.consultationStatusLabel} />
                  </dl>
                  {detail.consultationReference ? (
                    <Link className="mt-5 inline-flex rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2" href={`/owner/consultations/${detail.consultationReference}`}>
                      Review consultation
                    </Link>
                  ) : null}
                </section>
                <section className="rounded-2xl bg-brand-sage p-5 text-sm leading-6 text-text-secondary">
                  This record is rendered only after an aal2 owner session. No mutation controls are
                  exposed on this page.
                </section>
              </aside>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
