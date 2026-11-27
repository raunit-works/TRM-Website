import Link from 'next/link';
import { Container } from '@/components/ui/Container.tsx';
import { OwnerHeader } from '@/components/owner/OwnerHeader.tsx';
import { CONSULTATION_STATUS_LABELS } from '@/lib/consultation-states.ts';
import { requireOwnerPage } from '@/server/owner/session.ts';
import { getConsultationList } from '@/server/owner/workspace.ts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function OwnerConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const session = await requireOwnerPage();
  const params = await searchParams;
  const search = typeof params.search === 'string' ? params.search.slice(0, 120) : '';
  const status = typeof params.status === 'string' ? params.status : '';
  let rows;
  let unavailable = false;
  try {
    rows = await getConsultationList(session.client, { search, status });
  } catch {
    unavailable = true;
  }

  return (
    <>
      <OwnerHeader accessToken={session.accessToken} />
      <main className="py-10 md:py-14">
        <Container>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Consultations</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-primary md:text-4xl">
            Consultation review queue
          </h1>

          <form method="get" className="mt-8 grid gap-4 rounded-2xl border border-border bg-white p-5 md:grid-cols-[1fr_220px_auto] md:items-end">
            <label className="text-sm font-semibold text-primary" htmlFor="consultation-search">
              Search reference, enquiry or client
              <input
                id="consultation-search"
                name="search"
                defaultValue={search}
                maxLength={120}
                className="mt-2 w-full rounded-xl border border-border px-4 py-3 text-base font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              />
            </label>
            <label className="text-sm font-semibold text-primary" htmlFor="consultation-status">
              Status
              <select
                id="consultation-status"
                name="status"
                defaultValue={status}
                className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-base font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <option value="">All statuses</option>
                {Object.entries(CONSULTATION_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2">
              Apply filters
            </button>
          </form>

          {unavailable || !rows ? (
            <div role="alert" className="mt-8 rounded-2xl border border-error/25 bg-error-light p-6 text-sm text-error">
              Private records could not be loaded. No cached or sample data is shown.
            </div>
          ) : rows.length === 0 ? (
            <p className="mt-8 rounded-2xl bg-brand-sage p-6 text-sm text-text-secondary">
              No authorised consultation requests matched these filters.
            </p>
          ) : (
            <div className="mt-8 overflow-x-auto rounded-panel border border-border bg-white shadow-card">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead className="bg-brand-sage text-xs uppercase tracking-wide text-text-secondary">
                  <tr>
                    <th scope="col" className="px-5 py-4">Reference</th>
                    <th scope="col" className="px-5 py-4">Client</th>
                    <th scope="col" className="px-5 py-4">Status</th>
                    <th scope="col" className="px-5 py-4">Client time</th>
                    <th scope="col" className="px-5 py-4">Owner time</th>
                    <th scope="col" className="px-5 py-4">Submitted</th>
                    <th scope="col" className="px-5 py-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => (
                    <tr key={row.reference}>
                      <td className="px-5 py-4 font-semibold text-primary">{row.reference}</td>
                      <td className="px-5 py-4 text-primary">{row.clientName}</td>
                      <td className="px-5 py-4 text-text-secondary">{row.statusLabel}</td>
                      <td className="px-5 py-4 text-text-secondary">{row.requestedClientTime}</td>
                      <td className="px-5 py-4 text-text-secondary">{row.requestedOwnerTime}</td>
                      <td className="px-5 py-4 text-text-secondary">{row.submittedAt}</td>
                      <td className="px-5 py-4">
                        <Link className="font-semibold text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary" href={`/owner/consultations/${row.reference}`}>
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
