import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerHeader } from '@/components/owner/OwnerHeader.tsx';
import { ConsultationActions } from '@/components/owner/ConsultationActions.tsx';
import { ownerCsrfToken } from '@/server/owner/authorization.ts';
import { requireOwnerPage } from '@/server/owner/session.ts';
import { getConsultationDetail } from '@/server/owner/workspace.ts';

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

export default async function OwnerConsultationDetailPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const session = await requireOwnerPage();
  const { reference } = await params;
  if (!/^CON-[0-9A-F]{12}$/.test(reference)) notFound();

  let detail;
  let unavailable = false;
  try {
    detail = await getConsultationDetail(session.client, reference);
  } catch {
    unavailable = true;
  }
  if (!unavailable && !detail) notFound();

  const csrf = ownerCsrfToken(session.accessToken);

  return (
    <>
      <OwnerHeader accessToken={session.accessToken} />
      <main className="py-10 md:py-14">
        <Container className="max-w-[1100px]">
          <Link className="text-sm font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner/consultations">
            Back to consultations
          </Link>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Consultation detail</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-primary md:text-4xl">{detail?.reference ?? reference}</h1>

          {unavailable || !detail ? (
            <div role="alert" className="mt-8 rounded-2xl border border-error/25 bg-error-light p-6 text-sm text-error">
              This private record could not be loaded. No cached or sample data is shown.
            </div>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
              <div className="space-y-6">
                <section className="rounded-panel border border-border bg-white p-6 shadow-card md:p-8">
                  <h2 className="font-display text-xl font-semibold text-primary">Request summary</h2>
                  <dl className="mt-4">
                    <DetailRow label="Status" value={detail.statusLabel} />
                    <DetailRow label="Client" value={detail.clientName} />
                    <DetailRow label="Professional role" value={detail.professionalRole} />
                    <DetailRow label="Email" value={detail.email} />
                    <DetailRow label="Phone" value={detail.phone} />
                    <DetailRow label="Services" value={detail.services.join(', ')} />
                    <DetailRow label="Enquiry" value={detail.enquiryReference} />
                    <DetailRow label={detail.confirmedStartUtc ? "Effective time, client zone" : "Requested time, client zone"} value={detail.confirmedClientTime ?? detail.requestedClientTime} />
                    <DetailRow label={detail.confirmedStartUtc ? "Effective time, owner zone" : "Requested time, owner zone"} value={detail.confirmedOwnerTime ?? detail.requestedOwnerTime} />
                    <DetailRow label="Exact UTC instant" value={detail.confirmedStartUtc ?? detail.requestedStartUtc} />
                    <DetailRow label="Duration and buffer" value={`${detail.durationMinutes} minutes + ${detail.bufferMinutes} minutes`} />
                    <DetailRow label="Meeting mode" value={detail.meetingMode} />
                    <DetailRow label="Client timezone" value={detail.clientTimezone} />
                    <DetailRow label="Owner timezone" value={detail.ownerTimezone} />
                  </dl>
                </section>

                <section className="rounded-panel border border-border bg-white p-6 shadow-card md:p-8">
                  <h2 className="font-display text-xl font-semibold text-primary">Verification and external state</h2>
                  <dl className="mt-4">
                    <DetailRow label="Availability check" value={detail.availability.status} />
                    <DetailRow label="Availability checked at" value={detail.availability.checkedAt} />
                    <DetailRow label="Approved at" value={detail.approvedAt} />
                    <DetailRow label="Approved by" value={detail.approvedBy} />
                    <DetailRow label="Calendar status" value={detail.calendarStatus} />
                    <DetailRow label="Calendar operation" value={detail.calendarOperationStatus} />
                    <DetailRow label="Calendar event" value={detail.calendarEventId} />
                    <DetailRow label="Calendar error code" value={detail.calendarOperationError} />
                    <DetailRow label="Meet status" value={detail.meetStatus} />
                    <DetailRow label="Meet link" value={detail.meetUrl} />
                  </dl>
                  <p className="mt-5 rounded-2xl bg-brand-sage p-5 text-sm leading-6 text-text-secondary">
                    Owner approval does not create a Calendar event, Meet link or client email. Final
                    confirmation requires a separately authorised external registration step.
                  </p>
                </section>
              </div>

              <div className="space-y-6">
                <ConsultationActions reference={detail.reference} status={detail.status} csrf={csrf} />

                <section className="rounded-panel border border-border bg-white p-6 shadow-card">
                  <h2 className="font-display text-xl font-semibold text-primary">Private notes</h2>
                  {detail.ownerNotes.length === 0 ? (
                    <p className="mt-4 text-sm text-text-secondary">No owner notes recorded.</p>
                  ) : (
                    <ul className="mt-4 space-y-3 text-sm leading-6 text-text-secondary">
                      {detail.ownerNotes.map((note, index) => (
                        <li key={`${index}-${note.slice(0, 12)}`} className="rounded-2xl bg-brand-sage p-4">{note}</li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-panel border border-border bg-white p-6 shadow-card">
                  <h2 className="font-display text-xl font-semibold text-primary">Decision history</h2>
                  {detail.decisionHistory.length === 0 ? (
                    <p className="mt-4 text-sm text-text-secondary">No decisions recorded.</p>
                  ) : (
                    <ul className="mt-4 space-y-3 text-sm text-text-secondary">
                      {detail.decisionHistory.map((entry, index) => (
                        <li key={`${index}-${entry.createdAt}`}>
                          <span className="font-semibold text-primary">{entry.action}</span>
                          <span className="ml-2">{entry.createdAt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
