import type { Metadata } from 'next';
import { ServicePillars } from '@/components/service-page';

export const metadata: Metadata = {
  title: 'Service Pillars',
  description: 'The Five Service Pillars offered by Talkreach Media.',
};

export default function ServicePillarsPage() {
  return <ServicePillars />;
}