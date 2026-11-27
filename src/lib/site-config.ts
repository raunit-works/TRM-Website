const DEFAULT_SITE_URL = 'https://trm-website.netlify.app/';
const FUTURE_SITE_URL = 'https://talkreachmedia.com/';

const configuredSiteUrl =
  process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;

const parsedSiteUrl = new URL(configuredSiteUrl);

export const siteUrl = `${parsedSiteUrl.origin}/`;
export const siteOrigin = parsedSiteUrl.origin;
export const futureSiteUrl = FUTURE_SITE_URL;

const indexingFlag =
  process.env.SITE_INDEXABLE ?? process.env.NEXT_PUBLIC_SITE_INDEXABLE;

export const isIndexable = indexingFlag?.toLowerCase() === 'true';

export function absoluteUrl(pathname = '/'): string {
  const cleanPath = pathname.split(/[?#]/)[0].replace(/\/{2,}/g, '/');
  return new URL(cleanPath, siteUrl).toString();
}

export const publicRoutes = [
  '/',
  '/about',
  '/services',
  '/process',
  '/contact',
  '/privacy',
  '/terms',
] as const;
