import type { Metadata } from 'next';
import { absoluteUrl, isIndexable } from './site-config';

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
};

export function createPageMetadata({
  title,
  description,
  path,
  type = 'website',
}: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(path);

  return {
    title,
    description,
    alternates: { canonical },
    robots: isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Talkreach Media',
      type,
      locale: 'en_IN',
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: 'Talkreach Media healthcare digital marketing',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
  };
}
