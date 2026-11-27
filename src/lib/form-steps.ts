import { COUNTRY_DIAL_CODES, normalisePhoneNumber } from './validation.ts';
import type { ServiceId } from '../data/serviceCatalogue.ts';

export const CONTACT_FORM_STEPS = [
  {
    id: 'service',
    label: 'Service',
    title: 'Choose your support',
    description: 'Select one or more areas you would like help with.',
  },
  {
    id: 'consultation',
    label: 'Consultation',
    title: 'Prefer a free call?',
    description: 'Optionally request a 30-minute online consultation.',
  },
  {
    id: 'details',
    label: 'Details',
    title: 'Tell us about your work',
    description: 'Share the details we need to prepare a useful response.',
  },
  {
    id: 'review',
    label: 'Review',
    title: 'Review and send',
    description: 'Check everything before submitting your enquiry.',
  },
] as const;

export type ContactFormStepId = (typeof CONTACT_FORM_STEPS)[number]['id'];

export type ContactFormValues = {
  enquiryType: 'general' | 'consultation';
  serviceIds: ServiceId[];
  selectedSlotUtcISO: string | null;
  clientTimezone: string;
  clientTimezoneDetected: string;
  fullName: string;
  professionalRole: string;
  email: string;
  phoneCountry: keyof typeof COUNTRY_DIAL_CODES;
  phone: string;
  clinicName: string;
  city: string;
  socialProfileUrl: string;
  requirements: string;
  privacyAcknowledged: boolean;
};

export function isDetailsStepComplete(values: ContactFormValues): boolean {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  return (
    values.fullName.trim().length >= 2 &&
    values.fullName.trim().length <= 120 &&
    values.professionalRole.trim().length >= 2 &&
    values.professionalRole.trim().length <= 120 &&
    emailPattern.test(values.email.trim()) &&
    normalisePhoneNumber(values.phone, COUNTRY_DIAL_CODES[values.phoneCountry]) !== null &&
    values.requirements.trim().length >= 10 &&
    values.requirements.trim().length <= 5000 &&
    values.clinicName.trim().length <= 120 &&
    values.city.trim().length <= 120 &&
    values.socialProfileUrl.trim().length <= 500 &&
    values.privacyAcknowledged
  );
}

export function canAdvanceStep(
  stepIndex: number,
  values: ContactFormValues,
  consultationSelectable: boolean,
): boolean {
  if (stepIndex === 0) return values.serviceIds.length > 0;
  if (stepIndex === 1) {
    return values.enquiryType === 'general' || Boolean(values.selectedSlotUtcISO);
  }
  if (stepIndex === 2) return isDetailsStepComplete(values);
  return !consultationSelectable || values.enquiryType === 'general' || Boolean(values.selectedSlotUtcISO);
}
