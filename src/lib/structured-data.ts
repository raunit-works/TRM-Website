import { siteConfig as businessConfig } from '@/data/site';
import { absoluteUrl, siteUrl } from './site-config';

export function getStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}#organization`,
        name: businessConfig.brand.legalName,
        alternateName: businessConfig.brand.name,
        url: absoluteUrl('/'),
        description: businessConfig.brand.description,
        email: businessConfig.contact.email,
        telephone: businessConfig.contact.phone,
        logo: {
          '@type': 'ImageObject',
          '@id': `${siteUrl}#logo`,
          url: absoluteUrl('/images/talkreach-logo.png'),
          width: 2172,
          height: 724,
        },
        image: absoluteUrl('/images/talkreach-logo.png'),
        sameAs: [businessConfig.contact.instagram],
        areaServed: {
          '@type': 'AdministrativeArea',
          name: businessConfig.contact.serviceArea,
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Rakabganj',
          addressRegion: 'Uttar Pradesh',
          addressCountry: 'IN',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}#website`,
        url: absoluteUrl('/'),
        name: businessConfig.brand.name,
        description: businessConfig.brand.description,
        inLanguage: 'en-IN',
        publisher: { '@id': `${siteUrl}#organization` },
      },
    ],
  };
}
