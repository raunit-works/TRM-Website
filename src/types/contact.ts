import type { ServiceId } from '../data/serviceCatalogue.ts';
import type { AvailabilitySlot } from '../lib/availability.ts';

export type ContactMethod = {
  id: string;
  label: string;
  icon: string;
  value: string;
  href?: string | undefined;
  configured: boolean;
};

export type TrustIndicator = {
  id: string;
  label: string;
  description: string;
};

export type PublicContactService = {
  id: ServiceId;
  label: string;
  combinedPackage: boolean;
};

export type ContactAvailabilityView = {
  status: 'available' | 'disabled' | 'unavailable';
  slots: readonly AvailabilitySlot[];
  detectedClientTimezone: string;
  ownerTimezone: string;
};

export type ContactFieldIssue = {
  path: string;
  message: string;
};

export type ContactFormState = {
  status: 'idle' | 'success' | 'error';
  message: string | null;
  enquiryReference?: string;
  consultationReference?: string;
  issues?: readonly ContactFieldIssue[];
};

export const IDLE_CONTACT_FORM_STATE: ContactFormState = {
  status: 'idle',
  message: null,
};
