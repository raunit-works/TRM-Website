import { z } from 'zod';
import {
  SERVICE_IDS,
  type ServiceId,
} from '../data/serviceCatalogue.ts';
import {
  canonicalizeIanaTimeZone,
  isValidIanaTimeZone,
  parseUtcInstant,
} from './timezone.ts';
import {
  validateSelectedSlot,
  type TimeRange,
} from './availability.ts';
import { consultationConfig } from './consultation-config.ts';
import type {
  BookingConfiguration,
  ConsultationRequestInput,
  EnquirySubmissionInput,
  ValidatedConsultationRequestInput,
} from '../types/consultation.ts';

export type ValidationIssue = {
  path: string;
  message: string;
};

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; issues: ValidationIssue[] };

export type ConsultationValidationContext = {
  config?: BookingConfiguration;
  existingRanges?: readonly TimeRange[];
  googleBusyRanges?: readonly TimeRange[];
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const COUNTRY_DIAL_CODES = {
  AU: '+61',
  CA: '+1',
  DE: '+49',
  FR: '+33',
  GB: '+44',
  IN: '+91',
  SG: '+65',
  US: '+1',
  AE: '+971',
} as const;

export const COUNTRY_DIAL_OPTIONS = [
  { code: 'AU', name: 'Australia', dial: '+61' },
  { code: 'CA', name: 'Canada', dial: '+1' },
  { code: 'DE', name: 'Germany', dial: '+49' },
  { code: 'FR', name: 'France', dial: '+33' },
  { code: 'GB', name: 'United Kingdom', dial: '+44' },
  { code: 'IN', name: 'India', dial: '+91' },
  { code: 'SG', name: 'Singapore', dial: '+65' },
  { code: 'US', name: 'United States', dial: '+1' },
  { code: 'AE', name: 'United Arab Emirates', dial: '+971' },
] as const satisfies readonly {
  code: keyof typeof COUNTRY_DIAL_CODES;
  name: string;
  dial: string;
}[];

function normaliseDialCode(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed in COUNTRY_DIAL_CODES) {
    return COUNTRY_DIAL_CODES[trimmed as keyof typeof COUNTRY_DIAL_CODES];
  }
  if (/^\+?\d{1,3}$/.test(trimmed)) {
    return trimmed.startsWith('+') ? trimmed : `+${trimmed}`;
  }

  return null;
}

export function normalisePhoneNumber(
  value: string,
  countryDialCode?: string | null,
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const compact = trimmed.replace(/[\s().-]/g, '');
  let e164: string | null = null;

  if (/^\+\d+$/.test(compact)) {
    e164 = compact;
  } else if (/^00\d+$/.test(compact)) {
    e164 = `+${compact.slice(2)}`;
  } else if (/^\d+$/.test(compact)) {
    const dialCode = normaliseDialCode(countryDialCode);
    e164 = dialCode ? `${dialCode}${compact}` : null;
  }

  if (!e164) return null;

  const numeric = e164.slice(1);
  if (!/^[1-9]\d{7,14}$/.test(numeric)) return null;

  return e164;
}

function mapIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join('.') : 'root',
    message: issue.message,
  }));
}

const serviceIdSchema = z.enum(SERVICE_IDS);

const serviceIdsSchema = z
  .array(serviceIdSchema)
  .min(1, 'Select at least one service')
  .max(SERVICE_IDS.length, 'Too many services selected')
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'Duplicate services are not allowed',
  });

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => normalisePhoneNumber(value) !== null, {
    message: 'Enter a valid phone number',
  })
  .transform((value) => normalisePhoneNumber(value) as string);

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .default('')
  .superRefine((value, ctx) => {
    if (!value) return;
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: 'custom',
          message: 'Use an http or https URL',
        });
      }
    } catch {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid URL',
      });
    }
  })
  .transform((value) => (value ? value : undefined));

const clientTimezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine(isValidIanaTimeZone, 'Enter a valid IANA timezone identifier')
  .transform((value) => canonicalizeIanaTimeZone(value) as string);

const selectedSlotSchema = z
  .string()
  .refine((value) => parseUtcInstant(value) !== null, 'Enter a valid UTC slot')
  .transform((value) => (parseUtcInstant(value) as Date).toISOString());

const contactFieldsShape = {
  fullName: z.string().trim().min(2).max(120),
  professionalRole: z.string().trim().min(2).max(120),
  email: z.string().trim().regex(emailPattern, 'Enter a valid email address'),
  phone: phoneSchema,
  clinicName: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  socialProfileUrl: safeUrlSchema,
  requirements: z.string().trim().min(10).max(5000),
  serviceIds: serviceIdsSchema,
  source: z.enum([
    'homepage',
    'services_page',
    'process_page',
    'contact_page',
    'direct_contact',
  ]),
  privacyAcknowledged: z.literal(true),
};

export const generalEnquirySchema = z
  .object({
    ...contactFieldsShape,
    enquiryType: z.literal('general'),
  })
  .strict();

export const consultationRequestSchema = z
  .object({
    ...contactFieldsShape,
    enquiryType: z.literal('consultation'),
    selectedSlotUtcISO: selectedSlotSchema,
    clientTimezone: clientTimezoneSchema,
    clientTimezoneDetected: z.string().trim().max(120).optional(),
  })
  .strict();

export const enquirySubmissionSchema = z.discriminatedUnion('enquiryType', [
  generalEnquirySchema,
  consultationRequestSchema,
]);

export function validateEnquirySubmission(
  input: unknown,
): ValidationResult<EnquirySubmissionInput> {
  const parsed = enquirySubmissionSchema.safeParse(input);
  if (!parsed.success) return { success: false, issues: mapIssues(parsed.error) };
  return { success: true, data: parsed.data };
}

export function validateConsultationRequest(
  input: unknown,
  now: Date = new Date(),
  context: ConsultationValidationContext = {},
): ValidationResult<ValidatedConsultationRequestInput> {
  const parsed = consultationRequestSchema.safeParse(input);
  if (!parsed.success) return { success: false, issues: mapIssues(parsed.error) };

  const slotValidation = validateSelectedSlot({
    selectedSlotUtcISO: parsed.data.selectedSlotUtcISO,
    config: context.config ?? consultationConfig,
    existingRanges: context.existingRanges,
    googleBusyRanges: context.googleBusyRanges,
    now,
    clientTimezone: parsed.data.clientTimezone,
  });

  if (!slotValidation.valid || !slotValidation.slot) {
    return {
      success: false,
      issues: [
        {
          path: 'selectedSlotUtcISO',
          message: slotValidation.error ?? 'Invalid consultation slot',
        },
      ],
    };
  }

  const slot = slotValidation.slot;
  const data: ValidatedConsultationRequestInput = {
    fullName: parsed.data.fullName,
    professionalRole: parsed.data.professionalRole,
    email: parsed.data.email,
    phone: parsed.data.phone,
    clinicName: parsed.data.clinicName,
    city: parsed.data.city,
    socialProfileUrl: parsed.data.socialProfileUrl,
    requirements: parsed.data.requirements,
    serviceIds: parsed.data.serviceIds,
    source: parsed.data.source,
    privacyAcknowledged: parsed.data.privacyAcknowledged,
    enquiryType: 'consultation',
    clientTimezone: parsed.data.clientTimezone,
    requestedStartUtcISO: slot.startUtcISO,
    requestedEndUtcISO: slot.endUtcISO,
    requestedOccupiedUntilUtcISO: slot.occupiedUntilUtcISO,
    requestedOwnerLocalDate: slot.ownerDate,
    requestedOwnerLocalTime: slot.ownerStartTime,
    requestedClientLocalDate: slot.clientDate,
    requestedClientLocalTime: slot.clientStartTime,
  };

  return { success: true, data };
}

export function isKnownServiceId(value: string): value is ServiceId {
  return new Set<string>(SERVICE_IDS).has(value);
}
