import type { Metadata } from 'next';
import { ContactPageClient } from '@/app/contact/ContactPageClient';
import { getContactSubmissionEnabled } from '@/app/contact/actions';
import { isServiceId, type ServiceId } from '@/data/serviceCatalogue.ts';
import { consultationConfig } from '@/lib/consultation-config.ts';
import { createPageMetadata } from '@/lib/page-metadata';
import { getPublicAvailability } from '@/server/availability.ts';
import { getPublicServiceCatalogue } from '@/server/service-catalogue.ts';
import type { EnquirySource } from '@/types/consultation.ts';
import type { ContactAvailabilityView } from '@/types/contact.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'Contact Talkreach Media | Free Profile Review',
  description:
    'Contact Talkreach Media in Rakabganj, Lucknow by phone, email or WhatsApp. Send one structured enquiry and request a free consultation when scheduling is open.',
  path: '/contact',
});

type ContactSearchParams = Record<string, string | string[] | undefined>;

function readParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseSource(value: string | string[] | undefined): EnquirySource {
  const param = readParam(value);
  if (
    param === 'homepage' ||
    param === 'services_page' ||
    param === 'process_page' ||
    param === 'direct_contact'
  ) {
    return param;
  }
  return 'contact_page';
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<ContactSearchParams>;
}) {
  const params = await searchParams;
  const serviceParam = readParam(params.service);
  const initialServiceId: ServiceId | undefined =
    serviceParam && isServiceId(serviceParam) ? serviceParam : undefined;
  const initialRequestType =
    readParam(params.requestType) === 'consultation' ? 'consultation' : 'general';
  const source = parseSource(params.source);

  const [catalogue, availability] = await Promise.all([
    getPublicServiceCatalogue(),
    getPublicAvailability(),
  ]);

  const availabilityView: ContactAvailabilityView = {
    status: availability.status,
    slots: availability.slots,
    detectedClientTimezone:
      availability.status === 'available'
        ? availability.detectedClientTimezone
        : consultationConfig.clientTimezoneFallback,
    ownerTimezone: consultationConfig.ownerTimezone,
  };

  return (
    <ContactPageClient
      services={catalogue.services}
      catalogueStatus={catalogue.status}
      availability={availabilityView}
      initialServiceId={initialServiceId}
      initialRequestType={initialRequestType}
      source={source}
      submissionEnabled={await getContactSubmissionEnabled()}
    />
  );
}
