import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/page-metadata';
import {
  ServiceHero,
  ServiceIntroduction,
  ServicePillars,
  ServiceDetails,
  ProcessTimeline,
  PlatformCoverage,
  Responsibilities,
  ServiceFaq,
  FinalCTA,
} from '@/components/service-page';

export const metadata: Metadata = createPageMetadata({
  title: 'Digital Marketing Services for Doctors | Talkreach Media',
  description:
    'Explore digital marketing services for doctors, including personal branding, profile management, medical content creation, video production, social media management and analytics.',
  path: '/services',
});

export default function ServicesPage() {
  return (
    <>
      <ServiceHero />
      <ServiceIntroduction />
      <ServicePillars />
      <ServiceDetails />
      <ProcessTimeline />
      <PlatformCoverage />
      <Responsibilities />
      <ServiceFaq />
      <FinalCTA />
    </>
  );
}
