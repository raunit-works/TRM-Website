import type { ServiceId } from '../data/serviceCatalogue.ts';

export type EnquiryType = 'general' | 'consultation';

export type ConsultationBusinessStatus =
  | 'pending_approval'
  | 'approval_processing'
  | 'confirmed'
  | 'reschedule_proposed'
  | 'declined'
  | 'cancelled'
  | 'completed'
  | 'expired';

export type CalendarSyncStatus =
  | 'not_required'
  | 'pending'
  | 'synced'
  | 'failed'
  | 'cancelled'
  | 'reconciliation_required';

export type MeetGenerationStatus =
  | 'not_generated'
  | 'generated'
  | 'failed'
  | 'revoked';

export type OperationStatus =
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'ambiguous'
  | 'cancelled';

export type ApprovalAction =
  | 'approve'
  | 'decline'
  | 'propose_alternative'
  | 'reschedule'
  | 'cancel';

export type ReviewTokenPurpose =
  | 'owner_approval'
  | 'reschedule_approval'
  | 'cancellation_approval';

export type EnquirySource =
  | 'homepage'
  | 'services_page'
  | 'process_page'
  | 'contact_page'
  | 'direct_contact';

export type EnquiryContactFields = {
  fullName: string;
  professionalRole: string;
  email: string;
  phone: string;
  clinicName?: string | undefined;
  city?: string | undefined;
  socialProfileUrl?: string | undefined;
  requirements: string;
  serviceIds: ServiceId[];
  source: EnquirySource;
  privacyAcknowledged: true;
};

export type GeneralEnquiryInput = EnquiryContactFields & {
  enquiryType: 'general';
};

export type ConsultationRequestInput = EnquiryContactFields & {
  enquiryType: 'consultation';
  selectedSlotUtcISO: string;
  clientTimezone: string;
  clientTimezoneDetected?: string | undefined;
};

export type ValidatedConsultationRequestInput = EnquiryContactFields & {
  enquiryType: 'consultation';
  clientTimezone: string;
  requestedStartUtcISO: string;
  requestedEndUtcISO: string;
  requestedOccupiedUntilUtcISO: string;
  requestedOwnerLocalDate: string;
  requestedOwnerLocalTime: string;
  requestedClientLocalDate: string;
  requestedClientLocalTime: string;
};

export type EnquirySubmissionInput =
  | GeneralEnquiryInput
  | ConsultationRequestInput;

export type AvailabilityDateOverride = {
  date: string;
  isAvailable: boolean;
  startLocal?: string | null;
  endLocal?: string | null;
};

export type BookingConfiguration = {
  businessName: string;
  ownerEmail: string;
  ownerTimezone: 'Asia/Kolkata';
  clientTimezoneFallback: 'Asia/Kolkata';
  durationMinutes: number;
  bufferMinutes: number;
  slotIntervalMinutes: number;
  minLeadMinutes: number;
  bookingHorizonDays: number;
  meetingPlatform: 'google_meet';
  calendarId: 'primary';
  bookingEnabled: boolean;
  enquirySubmissionEnabled: boolean;
  workingDays: readonly number[];
  appointmentStartLocal: string | null;
  appointmentEndLocal: string | null;
  holidays: readonly string[];
  blockedDates: readonly string[];
  dateOverrides: readonly AvailabilityDateOverride[];
  suggestedWindow: {
    startLocal: string;
    endLocal: string;
    active: boolean;
  };
};
