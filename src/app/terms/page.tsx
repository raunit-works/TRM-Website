import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Terms of Service | Talkreach Media',
  description:
    'Review website usage information and service terms for Talkreach Media healthcare digital marketing and content support.',
  path: '/terms',
  type: 'article',
});

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16 md:px-8">
      <h1 className="text-4xl font-bold tracking-[-0.05em] text-primary">Terms of Service</h1>
      <p className="mt-6 text-base leading-7 text-text-muted">
        This page is a placeholder for the final terms document. Add legal wording and service details before publishing.
      </p>
    </div>
  );
}
