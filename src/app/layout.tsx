import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { absoluteUrl, isIndexable, siteUrl } from '@/lib/site-config';
import { getStructuredData } from '@/lib/structured-data';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const structuredData = JSON.stringify(getStructuredData()).replace(/</g, '\\u003c');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Talkreach Media ',
  description:
    'Talkreach Media supports doctors and healthcare professionals with digital marketing, profile management, medical content, video production and social media management in Lucknow.',
  applicationName: 'Talkreach Media',
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png', sizes: '1254x1254' },
    ],
    apple: [
      { url: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  },
  alternates: { canonical: absoluteUrl('/') },
  robots: isIndexable
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    title: 'Talkreach Media ',
    description:
      'Healthcare digital marketing for doctors in Lucknow, focused on credible profiles, medical content and professional video production.',
    url: absoluteUrl('/'),
    siteName: 'Talkreach Media',
    type: 'website',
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
    title: 'Talkreach Media ',
    description:
      'Healthcare digital marketing for doctors in Lucknow, focused on credible profiles, medical content and professional video production.',
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      </head>
      <body className={`${inter.variable} ${jakarta.variable}`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-primary focus:shadow-lg"
        >
          Skip to content
        </a>
        <div id="top" />
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
