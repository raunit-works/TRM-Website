import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import type { ConsultationRequestRow } from '../types/database.ts';
import { assertSafeEmail } from '../lib/email-security.ts';
import type { NotificationJob } from '../lib/notification-events.ts';
import {
  canConfirmConsultation,
  isValidMeetUrl,
  validateConfirmedBookingInvariants,
} from '../lib/consultation-states.ts';
import {
  formatUtcInTimeZone,
  isValidIanaTimeZone,
  parseUtcInstant,
} from '../lib/timezone.ts';
import { buildConfirmationNotificationJob } from '../lib/notification-outbox.ts';
import {
  assertGoogleEventId,
  GOOGLE_EVENT_ID_PATTERN,
  type GoogleCalendarEventInput,
} from './google/calendar-events.ts';

export class ConsultationConfirmationError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'ConsultationConfirmationError';
  }
}

export type ConfirmationConsultationData = Pick<
  ConsultationRequestRow,
  | 'id'
  | 'public_reference'
  | 'enquiry_id'
  | 'requested_start_utc'
  | 'requested_end_utc'
  | 'requested_occupied_until_utc'
  | 'proposed_start_utc'
  | 'proposed_end_utc'
  | 'proposed_occupied_until_utc'
  | 'business_status'
  | 'calendar_status'
  | 'meet_status'
  | 'google_calendar_event_id'
  | 'google_meet_url'
  | 'confirmed_start_utc'
  | 'confirmed_end_utc'
  | 'approved_at'
  | 'approved_by'
  | 'duration_minutes'
  | 'buffer_minutes'
  | 'owner_timezone'
  | 'client_timezone'
  | 'availability_verification'
  | 'version'
>;

export type ConfirmationEnquiryData = {
  id: string;
  public_reference: string;
  email: string;
  full_name: string;
};

export type ConfirmationRegistrationInput = {
  consultation: ConfirmationConsultationData;
  enquiry: ConfirmationEnquiryData;
  serviceLabels: readonly string[];
  actorOwnerId: string;
  env: Record<string, string | undefined>;
  calendarId?: string;
};

export type ConfirmationPreparation = {
  clientEventId: string;
  providerEventId: string;
  selectedStartUtc: string;
  selectedEndUtc: string;
  selectedOccupiedUntilUtc: string;
  expectedVersion: number;
  calendarEvent: Omit<GoogleCalendarEventInput, 'env' | 'fetchImpl' | 'tokenProvider'>;
  calendarOperation: {
    operationType: 'create';
    consultationId: string;
    clientEventId: string;
    providerEventId: string;
    idempotencyKey: string;
    status: 'pending';
  };
};

export type ConfirmationCalendarResult = {
  clientEventId: string;
  providerEventId: string;
  meetUrl: string;
  conferenceStatus: 'success';
};

export type ConfirmationCommand = {
  rpc: {
    name: 'owner_confirm_consultation';
    params: {
      p_public_reference: string;
      p_client_event_id: string;
      p_provider_event_id: string;
      p_google_meet_url: string;
      p_expected_version: number;
      p_calendar_start_utc: string;
      p_calendar_end_utc: string;
      p_actor_owner_id: string;
      p_idempotency_key: string;
      p_correlation_id: string;
    };
  };
  notificationJob: NotificationJob;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value: string | null | undefined, code: string): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new ConsultationConfirmationError(code);
  }
  return value;
}

function assertReference(value: string, code: string): string {
  if (!/^CON-[0-9A-F]{12}$/.test(value)) {
    throw new ConsultationConfirmationError(code);
  }
  return value;
}

function assertEnquiryReference(value: string, code: string): string {
  if (!/^ENQ-[0-9A-F]{12}$/.test(value)) {
    throw new ConsultationConfirmationError(code);
  }
  return value;
}

function assertText(value: string, code: string, maxLength: number): string {
  if (
    typeof value !== 'string' ||
    value.trim().length < 1 ||
    value.length > maxLength ||
    /[\r\n\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new ConsultationConfirmationError(code);
  }
  return value.trim();
}

function verificationField(
  value: unknown,
  key: string,
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const field = (value as Record<string, unknown>)[key];
  return typeof field === 'string' && field.trim() ? field : null;
}

function deterministicRegistrationIds(seedParts: readonly string[]): {
  clientEventId: string;
  providerEventId: string;
} {
  const digest = createHash('sha256').update(seedParts.join('|')).digest();
  const internal = Buffer.from(digest.subarray(0, 16));
  internal[6] = (internal[6] & 0x0f) | 0x50;
  internal[8] = (internal[8] & 0x3f) | 0x80;
  const internalHex = internal.toString('hex');
  const clientEventId = `${internalHex.slice(0, 8)}-${internalHex.slice(8, 12)}-${internalHex.slice(12, 16)}-${internalHex.slice(16, 20)}-${internalHex.slice(20, 32)}`;
  const providerEventId = digest.subarray(16, 32).toString('hex');
  assertGoogleEventId(providerEventId, 'confirmation_provider_event_id_invalid');
  return { clientEventId, providerEventId };
}

function selectedTimes(
  consultation: ConfirmationConsultationData,
): { start: Date; end: Date; occupiedUntil: Date } {
  const start = parseUtcInstant(
    consultation.proposed_start_utc ?? consultation.requested_start_utc,
  );
  const end = parseUtcInstant(
    consultation.proposed_end_utc ?? consultation.requested_end_utc,
  );
  const occupiedUntil = parseUtcInstant(
    consultation.proposed_occupied_until_utc ??
      consultation.requested_occupied_until_utc,
  );

  if (
    !start ||
    !end ||
    !occupiedUntil ||
    end.getTime() <= start.getTime() ||
    occupiedUntil.getTime() !==
      end.getTime() + consultation.buffer_minutes * 60_000 ||
    end.getTime() - start.getTime() !== consultation.duration_minutes * 60_000
  ) {
    throw new ConsultationConfirmationError('confirmation_window_invalid');
  }
  return { start, end, occupiedUntil };
}

export function assertConfirmationReady(
  consultation: ConfirmationConsultationData,
  actorOwnerId: string,
): { start: Date; end: Date; occupiedUntil: Date } {
  assertUuid(actorOwnerId, 'confirmation_actor_invalid');
  assertUuid(consultation.id, 'confirmation_consultation_id_invalid');
  assertReference(consultation.public_reference, 'confirmation_reference_invalid');

  if (
    consultation.business_status !== 'approval_processing' &&
    consultation.business_status !== 'reschedule_proposed'
  ) {
    throw new ConsultationConfirmationError('confirmation_status_invalid');
  }
  if (consultation.calendar_status !== 'pending') {
    throw new ConsultationConfirmationError('confirmation_calendar_status_invalid');
  }
  if (consultation.meet_status !== 'not_generated') {
    throw new ConsultationConfirmationError('confirmation_meet_status_invalid');
  }
  if (
    consultation.confirmed_start_utc ||
    consultation.confirmed_end_utc ||
    consultation.google_calendar_event_id ||
    consultation.google_meet_url
  ) {
    throw new ConsultationConfirmationError('confirmation_already_recorded');
  }
  if (
    !consultation.approved_at ||
    !consultation.approved_by ||
    consultation.approved_by !== actorOwnerId
  ) {
    throw new ConsultationConfirmationError('confirmation_owner_approval_invalid');
  }
  if (
    !Number.isInteger(consultation.version) ||
    consultation.version < 1 ||
    consultation.duration_minutes <= 0 ||
    consultation.buffer_minutes < 0
  ) {
    throw new ConsultationConfirmationError('confirmation_booking_values_invalid');
  }
  if (
    !isValidIanaTimeZone(consultation.owner_timezone) ||
    !isValidIanaTimeZone(consultation.client_timezone)
  ) {
    throw new ConsultationConfirmationError('confirmation_timezone_invalid');
  }

  const verification = consultation.availability_verification;
  if (verificationField(verification, 'status') !== 'clear') {
    throw new ConsultationConfirmationError('confirmation_availability_not_clear');
  }
  if (verificationField(verification, 'source') !== 'owner_workspace_server') {
    throw new ConsultationConfirmationError('confirmation_availability_untrusted');
  }
  const expectedOperation =
    consultation.business_status === 'reschedule_proposed'
      ? 'propose_alternative'
      : 'approve';
  if (verificationField(verification, 'operation') !== expectedOperation) {
    throw new ConsultationConfirmationError('confirmation_availability_operation_mismatch');
  }

  const times = selectedTimes(consultation);
  const verifiedStart = parseUtcInstant(
    verificationField(verification, 'selected_start_utc') ?? '',
  );
  if (!verifiedStart || verifiedStart.getTime() !== times.start.getTime()) {
    throw new ConsultationConfirmationError('confirmation_availability_slot_mismatch');
  }

  return times;
}

export function prepareConfirmation(
  input: ConfirmationRegistrationInput,
): ConfirmationPreparation {
  const times = assertConfirmationReady(input.consultation, input.actorOwnerId);
  const reference = assertReference(
    input.consultation.public_reference,
    'confirmation_reference_invalid',
  );
  const enquiryReference = assertEnquiryReference(
    input.enquiry.public_reference,
    'confirmation_enquiry_reference_invalid',
  );
  if (input.enquiry.id !== input.consultation.enquiry_id) {
    throw new ConsultationConfirmationError('confirmation_enquiry_mismatch');
  }

  const clientEmail = (() => {
    try {
      return assertSafeEmail(input.enquiry.email, 'client_email');
    } catch {
      throw new ConsultationConfirmationError('confirmation_client_email_invalid');
    }
  })();
  const clientName = assertText(
    input.enquiry.full_name,
    'confirmation_client_name_invalid',
    200,
  );
  const serviceLabels = input.serviceLabels.map((label) =>
    assertText(label, 'confirmation_service_label_invalid', 120),
  );

  const { clientEventId, providerEventId } = deterministicRegistrationIds([
    'talkreach.calendar.registration.v2',
    input.consultation.id,
    reference,
    input.consultation.approved_at ?? '',
    input.actorOwnerId,
    String(input.consultation.version),
    times.start.toISOString(),
    times.end.toISOString(),
    times.occupiedUntil.toISOString(),
  ]);
  const selectedStartUtc = times.start.toISOString();
  const selectedEndUtc = times.end.toISOString();

  return {
    clientEventId,
    providerEventId,
    selectedStartUtc,
    selectedEndUtc,
    selectedOccupiedUntilUtc: times.occupiedUntil.toISOString(),
    expectedVersion: input.consultation.version,
    calendarEvent: {
      eventId: providerEventId,
      clientEventId,
      consultationReference: reference,
      enquiryReference,
      clientEmail,
      clientName,
      serviceLabels,
      start: times.start,
      end: times.end,
      occupiedUntil: times.occupiedUntil,
      ownerTimezone: input.consultation.owner_timezone,
      clientTimezone: input.consultation.client_timezone,
      ...(input.calendarId ? { calendarId: input.calendarId } : {}),
    },
    calendarOperation: {
      operationType: 'create',
      consultationId: input.consultation.id,
      clientEventId,
      providerEventId,
      idempotencyKey: `calendar_create_${providerEventId}`,
      status: 'pending',
    },
  };
}

export function newConfirmationIds(): { idempotencyKey: string; correlationId: string } {
  return {
    idempotencyKey: randomUUID(),
    correlationId: randomUUID(),
  };
}

export function assertCalendarRegistrationResult(
  consultation: ConfirmationConsultationData,
  result: ConfirmationCalendarResult,
  preparation: ConfirmationPreparation,
): void {
  if (!canConfirmConsultation({
    from: consultation.business_status,
    calendarStatus: 'synced',
    meetUrl: result.meetUrl,
  })) {
    throw new ConsultationConfirmationError('confirmation_state_transition_invalid');
  }
  if (result.clientEventId !== preparation.clientEventId) {
    throw new ConsultationConfirmationError('confirmation_client_event_id_mismatch');
  }
  if (
    !GOOGLE_EVENT_ID_PATTERN.test(result.providerEventId) ||
    result.providerEventId !== preparation.providerEventId
  ) {
    throw new ConsultationConfirmationError('confirmation_provider_event_id_invalid');
  }
  if (result.conferenceStatus !== 'success') {
    throw new ConsultationConfirmationError('confirmation_conference_not_successful');
  }
  if (!isValidMeetUrl(result.meetUrl)) {
    throw new ConsultationConfirmationError('confirmation_meet_url_invalid');
  }

  const start = new Date(preparation.selectedStartUtc);
  const ownerLocal = formatUtcInTimeZone(
    start,
    consultation.owner_timezone,
  );
  const clientLocal = formatUtcInTimeZone(
    start,
    consultation.client_timezone,
  );
  const validation = validateConfirmedBookingInvariants({
    businessStatus: 'confirmed',
    confirmedStartUtc: preparation.selectedStartUtc,
    confirmedEndUtc: preparation.selectedEndUtc,
    confirmedOccupiedUntilUtc: preparation.selectedOccupiedUntilUtc,
    durationMinutes: consultation.duration_minutes,
    bufferMinutes: consultation.buffer_minutes,
    approvedBy: consultation.approved_by,
    approvedAt: consultation.approved_at,
    calendarStatus: 'synced',
    calendarEventId: result.providerEventId,
    meetStatus: 'generated',
    meetUrl: result.meetUrl,
    ownerTimezone: consultation.owner_timezone,
    confirmedOwnerLocalDate: ownerLocal?.date,
    confirmedOwnerLocalTime: ownerLocal?.time,
    clientTimezone: consultation.client_timezone,
    confirmedClientLocalDate: clientLocal?.date,
    confirmedClientLocalTime: clientLocal?.time,
  });
  if (!validation.valid) {
    throw new ConsultationConfirmationError(
      `confirmation_invariant_failed:${validation.errors.join(',')}`,
    );
  }
}

export function buildConfirmationCommand(input: {
  consultation: ConfirmationConsultationData;
  enquiry: ConfirmationEnquiryData;
  actorOwnerId: string;
  preparation: ConfirmationPreparation;
  result: ConfirmationCalendarResult;
  ids: { idempotencyKey: string; correlationId: string };
}): ConfirmationCommand {
  assertUuid(input.actorOwnerId, 'confirmation_actor_invalid');
  assertCalendarRegistrationResult(
    input.consultation,
    input.result,
    input.preparation,
  );
  assertUuid(input.ids.idempotencyKey, 'confirmation_idempotency_key_invalid');
  assertUuid(input.ids.correlationId, 'confirmation_correlation_id_invalid');

  const confirmedConsultation = {
    id: input.consultation.id,
    publicReference: input.enquiry.public_reference,
    consultationReference: input.consultation.public_reference,
    requestedStartUtcISO: input.preparation.selectedStartUtc,
    requestedEndUtcISO: input.preparation.selectedEndUtc,
    clientTimezone: input.consultation.client_timezone,
    ownerTimezone: 'Asia/Kolkata' as const,
    durationMinutes: input.consultation.duration_minutes,
    bufferMinutes: input.consultation.buffer_minutes,
    businessStatus: 'confirmed' as const,
    meetingPlatform: 'google_meet' as const,
    detectedClientTimezone: null,
  };
  const enquiry = {
    id: input.enquiry.id,
    idempotencyKey: `enq_${input.enquiry.public_reference.toLowerCase()}`,
    publicReference: input.enquiry.public_reference,
    enquiryType: 'consultation' as const,
    fullName: input.enquiry.full_name,
    professionalRole: '',
    email: input.enquiry.email,
    phoneE164: '',
    clinicName: null,
    city: null,
    socialProfileUrl: null,
    requirements: '',
    serviceLabels: [],
    createdAtIso: new Date().toISOString(),
    status: 'confirmed',
    source: 'owner_confirmation',
  };

  return {
    rpc: {
      name: 'owner_confirm_consultation',
      params: {
        p_public_reference: input.consultation.public_reference,
        p_client_event_id: input.preparation.clientEventId,
        p_provider_event_id: input.result.providerEventId,
        p_google_meet_url: input.result.meetUrl,
        p_expected_version: input.preparation.expectedVersion,
        p_calendar_start_utc: input.preparation.selectedStartUtc,
        p_calendar_end_utc: input.preparation.selectedEndUtc,
        p_actor_owner_id: input.actorOwnerId,
        p_idempotency_key: input.ids.idempotencyKey,
        p_correlation_id: input.ids.correlationId,
      },
    },
    notificationJob: buildConfirmationNotificationJob(enquiry, confirmedConsultation),
  };
}
