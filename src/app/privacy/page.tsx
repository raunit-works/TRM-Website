import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Privacy Policy | Talkreach Media',
  description:
    'Read how Talkreach Media handles website enquiries, direct communications and information shared through this website.',
  path: '/privacy',
  type: 'article',
});

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16 md:px-8">
      <h1 className="text-4xl font-bold tracking-[-0.05em] text-primary">Privacy Policy</h1>
      <p className="mt-6 text-base leading-7 text-text-muted">
        This page is a placeholder for the final privacy policy. Update it with approved legal language before launch.
      </p>
    </div>
  );
}
