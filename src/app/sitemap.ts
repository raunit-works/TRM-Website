import type { MetadataRoute } from 'next';
import { absoluteUrl, publicRoutes } from '@/lib/site-config';

export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.map((route) => ({ url: absoluteUrl(route) }));
}
