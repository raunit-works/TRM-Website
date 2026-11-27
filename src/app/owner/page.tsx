import Link from 'next/link';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerHeader } from '@/components/owner/OwnerHeader.tsx';
import { requireOwnerPage } from '@/server/owner/session.ts';
import { getOwnerDashboard } from '@/server/owner/workspace.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
      <p className="text-sm font-semibold text-text-secondary">{label}</p>
      <p className="mt-3 font-display text-3xl font-semibold text-primary">{value}</p>
    </div>
  );
}

export default async function OwnerDashboardPage() {
  const session = await requireOwnerPage();
  let dashboard;
  let unavailable = false;
  try {
    dashboard = await getOwnerDashboard(session.client);
  } catch {
    unavailable = true;
  }

  return (
    <>
      <OwnerHeader accessToken={session.accessToken} />
      <main className="py-10 md:py-14">
        <Container>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Overview</p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-primary md:text-4xl">
                Consultation and enquiry review
              </h1>
            </div>
            <p className="text-sm text-text-secondary">
              MFA verified · {session.profile?.display_name ?? 'Owner'}
            </p>
          </div>

          {unavailable || !dashboard ? (
            <div role="alert" className="mt-8 rounded-2xl border border-error/25 bg-error-light p-6 text-sm text-error">
              Private records could not be loaded. No cached or sample data is shown.
            </div>
          ) : (
            <>
              <section aria-label="Request counts" className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Enquiries" value={dashboard.enquiryCount} />
                <StatCard label="Pending consultations" value={dashboard.pendingConsultationCount} />
                <StatCard label="Confirmed consultations" value={dashboard.confirmedConsultationCount} />
                <StatCard label="Declined consultations" value={dashboard.declinedConsultationCount} />
              </section>

              <section className="mt-10 rounded-panel border border-border bg-white p-6 shadow-card md:p-8">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <h2 className="font-display text-xl font-semibold text-primary">Recent requests</h2>
                  <Link className="text-sm font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href="/owner/enquiries">
                    View all enquiries
                  </Link>
                </div>

                {dashboard.recentRequests.length === 0 ? (
                  <p className="mt-6 rounded-2xl bg-brand-sage p-5 text-sm text-text-secondary">
                    No enquiries have been received yet. Public submission remains disabled.
                  </p>
                ) : (
                  <ul className="mt-6 divide-y divide-border">
                    {dashboard.recentRequests.map((request) => (
                      <li key={request.reference} className="flex flex-col gap-2 py-4 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="font-semibold text-primary">{request.clientName}</p>
                          <p className="text-sm text-text-secondary">
                            {request.reference} · {request.type} · {request.submittedAt}
                          </p>
                        </div>
                        {request.consultationReference ? (
                          <Link
                            className="self-start text-sm font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary md:self-auto"
                            href={`/owner/consultations/${request.consultationReference}`}
                          >
                            Review consultation
                          </Link>
                        ) : (
                          <Link
                            className="self-start text-sm font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary md:self-auto"
                            href={`/owner/enquiries/${request.reference}`}
                          >
                            View enquiry
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </Container>
      </main>
    </>
  );
}
