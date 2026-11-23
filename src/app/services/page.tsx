import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'Services — Talkreach Media',
  description:
    'Talkreach Media helps doctors and clinic owners in India and the United States build a structured, professional digital presence through strategy, content creation, presence management and performance support.',
};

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
