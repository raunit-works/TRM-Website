export const NOTIFICATION_OPERATION_TYPES = [
  'owner_enquiry',
  'client_acknowledgement',
  'approval_confirmation',
  'alternative_proposal',
  'reschedule_notice',
  'cancellation_notice',
] as const;

export type NotificationOperationType =
  (typeof NOTIFICATION_OPERATION_TYPES)[number];

export const NOTIFICATION_EVENT_KINDS = [
  'owner_general_enquiry',
  'owner_consultation_request',
  'client_general_acknowledgement',
  'client_consultation_acknowledgement',
  'client_confirmed_consultation',
  'client_declined_consultation',
  'client_reschedule_proposal',
  'client_cancellation_notice',
] as const;

export type NotificationEventKind = (typeof NOTIFICATION_EVENT_KINDS)[number];

export const NOTIFICATION_EVENT_OPERATION_MAP: Readonly<
  Record<NotificationEventKind, NotificationOperationType>
> = {
  owner_general_enquiry: 'owner_enquiry',
  owner_consultation_request: 'owner_enquiry',
  client_general_acknowledgement: 'client_acknowledgement',
  client_consultation_acknowledgement: 'client_acknowledgement',
  client_confirmed_consultation: 'approval_confirmation',
  client_declined_consultation: 'cancellation_notice',
  client_reschedule_proposal: 'alternative_proposal',
  client_cancellation_notice: 'cancellation_notice',
};

export type PersistedEnquiryNotificationFields = {
  publicReference: string;
  enquiryType: 'general' | 'consultation';
  fullName: string;
  professionalRole: string;
  email: string;
  phoneE164: string;
  clinicName: string | null;
  city: string | null;
  socialProfileUrl: string | null;
  requirements: string;
  serviceLabels: readonly string[];
  createdAtIso: string;
  status: string;
  source: string;
};

export type PersistedConsultationNotificationFields = {
  publicReference: string;
  consultationReference: string;
  requestedStartUtcISO: string;
  requestedEndUtcISO: string;
  clientTimezone: string;
  ownerTimezone: 'Asia/Kolkata';
  durationMinutes: number;
  bufferMinutes: number;
  businessStatus: string;
  meetingPlatform: 'google_meet';
  detectedClientTimezone: string | null;
};

export type NotificationTemplateKey =
  | 'owner-general-enquiry'
  | 'owner-consultation-request'
  | 'client-general-acknowledgement'
  | 'client-consultation-acknowledgement'
  | 'client-confirmed-consultation'
  | 'client-declined-consultation'
  | 'client-reschedule-proposal'
  | 'client-cancellation-notice';

export type NotificationJob = {
  eventKind: NotificationEventKind;
  operationType: NotificationOperationType;
  templateKey: NotificationTemplateKey;
  recipientEmail: string;
  idempotencyKey: string;
  enquiryId: string | null;
  consultationId: string | null;
};

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};
