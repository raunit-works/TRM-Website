import { Container } from '@/components/ui/Container.tsx';

export default function OwnerLoading() {
  return (
    <main className="py-16">
      <Container className="max-w-[700px]">
        <div role="status" aria-live="polite" className="rounded-panel border border-border bg-white p-8 shadow-card">
          <p className="text-sm font-semibold text-secondary">Loading private workspace…</p>
          <div className="mt-5 h-3 w-2/3 animate-pulse rounded-full bg-brand-sage" />
          <div className="mt-3 h-3 w-1/2 animate-pulse rounded-full bg-brand-sage" />
          <div className="mt-8 h-24 animate-pulse rounded-2xl bg-brand-sage" />
        </div>
      </Container>
    </main>
  );
}
