import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/page-metadata';
import { ProcessHero } from "@/components/process/ProcessHero";
import { ProcessSteps } from "@/components/process/ProcessSteps";
import { ConsultationOverview } from "@/components/process/ConsultationOverview";
import { ProcessTimeline } from "@/components/process/ProcessTimeline";
import { ProcessDifference } from "@/components/process/ProcessDifference";
import { ProcessCTA } from "@/components/process/ProcessCTA";

export const metadata: Metadata = createPageMetadata({
  title: 'Our Digital Marketing Process for Doctors | Talkreach Media',
  description:
    'See the five-step Talkreach Media process for doctor personal branding, content planning, medical video production and ongoing digital profile support.',
  path: '/process',
});

export default function ProcessPage() {
  return (
    <>
      <ProcessHero />

      <ProcessSteps />

      <ConsultationOverview />

      <ProcessTimeline />

      <ProcessDifference />

      <ProcessCTA />
    </>
  );
}