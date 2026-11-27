import { consultationConfig } from './consultation-config.ts';
import type { BookingConfiguration } from '../types/consultation.ts';

export type FeatureEnvironment = Record<string, string | undefined>;

export type EnvironmentStatus = {
  configured: boolean;
  supabaseUrl: boolean;
  publishableKey: boolean;
  serviceRoleKey: boolean;
  ownerEmail: boolean;
  enquiryFlag: boolean;
  bookingFlag: boolean;
  enquirySubmissionEnabled: boolean;
  consultationBookingEnabled: boolean;
  missing: string[];
};

export type GateReadiness = {
  validDatabaseConfig?: boolean;
  futureIntegrationsConfigured?: boolean;
  controlledServerPathConfigured?: boolean;
};

function isTrue(value: string | undefined): boolean {
  return value === 'true';
}

export function getEnvironmentStatus(
  env: FeatureEnvironment = process.env as FeatureEnvironment,
): EnvironmentStatus {
  const supabaseUrl = Boolean(env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = Boolean(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const serviceRoleKey = Boolean(env.SUPABASE_SERVICE_ROLE_KEY);
  const ownerEmail = Boolean(env.OWNER_EMAIL);
  const enquiryFlag = isTrue(env.ENQUIRY_SUBMISSION_ENABLED);
  const bookingFlag = isTrue(env.CONSULTATION_BOOKING_ENABLED);
  const missing: string[] = [];

  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!publishableKey) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!ownerEmail) missing.push('OWNER_EMAIL');

  return {
    configured: missing.length === 0,
    supabaseUrl,
    publishableKey,
    serviceRoleKey,
    ownerEmail,
    enquiryFlag,
    bookingFlag,
    enquirySubmissionEnabled:
      consultationConfig.enquirySubmissionEnabled && enquiryFlag,
    consultationBookingEnabled: consultationConfig.bookingEnabled && bookingFlag,
    missing,
  };
}

export function isEnquirySubmissionEnabled(
  env: FeatureEnvironment = process.env as FeatureEnvironment,
): boolean {
  return getEnvironmentStatus(env).enquirySubmissionEnabled;
}

export function isConsultationBookingEnabled(
  env: FeatureEnvironment = process.env as FeatureEnvironment,
): boolean {
  return getEnvironmentStatus(env).consultationBookingEnabled;
}

export function isOwnerScheduleConfigured(
  config: BookingConfiguration = consultationConfig,
): boolean {
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  return (
    config.ownerTimezone === 'Asia/Kolkata' &&
    config.workingDays.length > 0 &&
    config.workingDays.every(
      (day) => Number.isInteger(day) && day >= 0 && day <= 6,
    ) &&
    typeof config.appointmentStartLocal === 'string' &&
    timePattern.test(config.appointmentStartLocal) &&
    typeof config.appointmentEndLocal === 'string' &&
    timePattern.test(config.appointmentEndLocal) &&
    config.appointmentEndLocal > config.appointmentStartLocal &&
    config.durationMinutes > 0 &&
    config.bufferMinutes >= 0 &&
    config.slotIntervalMinutes > 0 &&
    config.minLeadMinutes >= 0 &&
    config.bookingHorizonDays > 0
  );
}

export function isEnquirySubmissionAuthorized(
  env: FeatureEnvironment = process.env as FeatureEnvironment,
  readiness: GateReadiness = {},
): boolean {
  const status = getEnvironmentStatus(env);

  return (
    status.enquirySubmissionEnabled &&
    (readiness.validDatabaseConfig ?? status.configured) &&
    (readiness.controlledServerPathConfigured ?? false)
  );
}

export function isPublicBookingAuthorized(
  env: FeatureEnvironment = process.env as FeatureEnvironment,
  config: BookingConfiguration = consultationConfig,
  readiness: GateReadiness = {},
): boolean {
  const status = getEnvironmentStatus(env);

  return (
    status.consultationBookingEnabled &&
    isOwnerScheduleConfigured(config) &&
    (readiness.validDatabaseConfig ?? status.configured) &&
    (readiness.futureIntegrationsConfigured ?? false)
  );
}
