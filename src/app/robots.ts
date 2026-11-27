import type { MetadataRoute } from 'next';
import { absoluteUrl, isIndexable } from '@/lib/site-config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: isIndexable
      ? [{ userAgent: '*', allow: '/' }]
      : [{ userAgent: '*', disallow: '/' }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
