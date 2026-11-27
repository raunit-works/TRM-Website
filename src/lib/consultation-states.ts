import type { ConsultationBusinessStatus } from '../types/consultation.ts';
import { formatUtcInTimeZone, parseUtcInstant } from './timezone.ts';

export const CONSULTATION_STATUSES = [
  'pending_approval',
  'approval_processing',
  'confirmed',
  'reschedule_proposed',
  'declined',
  'cancelled',
  'completed',
  'expired',
] as const satisfies readonly ConsultationBusinessStatus[];

export const CONSULTATION_STATUS_LABELS: Record<
  ConsultationBusinessStatus,
  string
> = {
  pending_approval: 'Pending Approval',
  approval_processing: 'Approval Processing',
  confirmed: 'Confirmed',
  reschedule_proposed: 'Reschedule Proposed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
  expired: 'Expired',
};

export const CONSULTATION_TRANSITIONS: Record<
  ConsultationBusinessStatus,
  readonly ConsultationBusinessStatus[]
> = {
  pending_approval: ['approval_processing', 'declined', 'cancelled', 'expired'],
  approval_processing: [
    'pending_approval',
    'confirmed',
    'reschedule_proposed',
    'declined',
    'cancelled',
  ],
  confirmed: ['reschedule_proposed', 'cancelled', 'completed'],
  reschedule_proposed: [
    'confirmed',
    'pending_approval',
    'declined',
    'cancelled',
  ],
  declined: [],
  cancelled: [],
  completed: [],
  expired: [],
};

export function canTransitionConsultation(
  from: ConsultationBusinessStatus,
  to: ConsultationBusinessStatus,
): boolean {
  return CONSULTATION_TRANSITIONS[from].includes(to);
}

export function assertConsultationTransition(
  from: ConsultationBusinessStatus,
  to: ConsultationBusinessStatus,
): void {
  if (!canTransitionConsultation(from, to)) {
    throw new Error(`Invalid consultation transition: ${from} -> ${to}`);
  }
}

export function isValidMeetUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'meet.google.com' ||
        url.hostname.endsWith('.meet.google.com')) &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function canConfirmConsultation(input: {
  from: ConsultationBusinessStatus;
  calendarStatus: 'synced';
  meetUrl: string | null | undefined;
}): boolean {
  return (
    (input.from === 'approval_processing' ||
      input.from === 'reschedule_proposed') &&
    canTransitionConsultation(input.from, 'confirmed') &&
    input.calendarStatus === 'synced' &&
    isValidMeetUrl(input.meetUrl)
  );
}

export function canApplyReschedule(input: {
  from: ConsultationBusinessStatus;
  clientAccepted: boolean;
  calendarStatus: 'synced';
  meetUrl: string | null | undefined;
}): boolean {
  return (
    input.from === 'reschedule_proposed' &&
    input.clientAccepted &&
    canConfirmConsultation({
      from: input.from,
      calendarStatus: input.calendarStatus,
      meetUrl: input.meetUrl,
    })
  );
}

export type ConfirmedBookingInvariantInput = {
  businessStatus: ConsultationBusinessStatus;
  confirmedStartUtc?: string | Date | null;
  confirmedEndUtc?: string | Date | null;
  confirmedOccupiedUntilUtc?: string | Date | null;
  durationMinutes: number;
  bufferMinutes: number;
  approvedBy?: string | null;
  approvedAt?: string | null;
  calendarStatus: string;
  calendarEventId?: string | null;
  meetStatus: string;
  meetUrl?: string | null;
  ownerTimezone?: string;
  confirmedOwnerLocalDate?: string;
  confirmedOwnerLocalTime?: string;
  clientTimezone?: string;
  confirmedClientLocalDate?: string;
  confirmedClientLocalTime?: string;
};

export type InvariantValidationResult = {
  valid: boolean;
  errors: string[];
};

export function validateConfirmedBookingInvariants(
  input: ConfirmedBookingInvariantInput,
): InvariantValidationResult {
  const errors: string[] = [];
  const start = parseUtcInstant(input.confirmedStartUtc ?? '');
  const end = parseUtcInstant(input.confirmedEndUtc ?? '');
  const occupiedUntil = input.confirmedOccupiedUntilUtc
    ? parseUtcInstant(input.confirmedOccupiedUntilUtc)
    : null;

  if (input.businessStatus !== 'confirmed') {
    errors.push('status_not_confirmed');
  }
  if (!start || !end) {
    errors.push('missing_confirmed_range');
  } else {
    const expectedDuration =
      (end.getTime() - start.getTime()) / 60_000;
    if (expectedDuration !== input.durationMinutes) {
      errors.push('incorrect_duration');
    }
    if (
      occupiedUntil &&
      occupiedUntil.getTime() !== end.getTime() + input.bufferMinutes * 60_000
    ) {
      errors.push('incorrect_buffer');
    }

    if (input.ownerTimezone && input.confirmedOwnerLocalDate && input.confirmedOwnerLocalTime) {
      const ownerLocal = formatUtcInTimeZone(start, input.ownerTimezone);
      if (
        !ownerLocal ||
        ownerLocal.date !== input.confirmedOwnerLocalDate ||
        ownerLocal.time !== input.confirmedOwnerLocalTime
      ) {
        errors.push('owner_local_mismatch');
      }
    }
    if (input.clientTimezone && input.confirmedClientLocalDate && input.confirmedClientLocalTime) {
      const clientLocal = formatUtcInTimeZone(start, input.clientTimezone);
      if (
        !clientLocal ||
        clientLocal.date !== input.confirmedClientLocalDate ||
        clientLocal.time !== input.confirmedClientLocalTime
      ) {
        errors.push('client_local_mismatch');
      }
    }
  }

  if (!input.approvedBy || !input.approvedAt) {
    errors.push('missing_owner_approval');
  }
  if (input.calendarStatus !== 'synced' || !input.calendarEventId?.trim()) {
    errors.push('missing_calendar_confirmation');
  }
  if (input.meetStatus !== 'generated' || !isValidMeetUrl(input.meetUrl)) {
    errors.push('missing_meet_confirmation');
  }

  return { valid: errors.length === 0, errors };
}

export function shouldAutoCompleteExpiredConsultation(): false {
  return false;
}
