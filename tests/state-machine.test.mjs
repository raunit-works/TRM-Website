import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSULTATION_STATUSES,
  CONSULTATION_STATUS_LABELS,
  canTransitionConsultation,
  assertConsultationTransition,
  canConfirmConsultation,
  canApplyReschedule,
  shouldAutoCompleteExpiredConsultation,
  validateConfirmedBookingInvariants,
} from '../src/lib/consultation-states.ts';

const validMeetUrl = 'https://meet.google.com/abc-defg-hij';

test('all approved consultation statuses are represented', () => {
  assert.deepEqual(CONSULTATION_STATUSES, [
    'pending_approval',
    'approval_processing',
    'confirmed',
    'reschedule_proposed',
    'declined',
    'cancelled',
    'completed',
    'expired',
  ]);
  assert.equal(CONSULTATION_STATUS_LABELS.pending_approval, 'Pending Approval');
});

test('permitted transitions are allowed and invalid transitions are rejected', () => {
  assert.equal(canTransitionConsultation('pending_approval', 'approval_processing'), true);
  assert.equal(canTransitionConsultation('pending_approval', 'confirmed'), false);
  assert.equal(canTransitionConsultation('confirmed', 'completed'), true);
  assert.equal(canTransitionConsultation('completed', 'confirmed'), false);
  assert.throws(() => assertConsultationTransition('declined', 'confirmed'));
});

test('confirmation requires calendar success and a valid Meet URL', () => {
  assert.equal(
    canConfirmConsultation({
      from: 'approval_processing',
      calendarStatus: 'synced',
      meetUrl: validMeetUrl,
    }),
    true,
  );

  assert.equal(
    canConfirmConsultation({
      from: 'pending_approval',
      calendarStatus: 'synced',
      meetUrl: validMeetUrl,
    }),
    false,
  );

  assert.equal(
    canConfirmConsultation({
      from: 'approval_processing',
      calendarStatus: 'synced',
      meetUrl: 'https://example.com/fake-meet',
    }),
    false,
  );
});

test('reschedule application requires client acceptance and registered replacement', () => {
  assert.equal(
    canApplyReschedule({
      from: 'reschedule_proposed',
      clientAccepted: true,
      calendarStatus: 'synced',
      meetUrl: validMeetUrl,
    }),
    true,
  );

  assert.equal(
    canApplyReschedule({
      from: 'reschedule_proposed',
      clientAccepted: false,
      calendarStatus: 'synced',
      meetUrl: validMeetUrl,
    }),
    false,
  );
});

test('confirmed bookings require complete approval, calendar and Meet invariants', () => {
  const valid = validateConfirmedBookingInvariants({
    businessStatus: 'confirmed',
    confirmedStartUtc: '2026-11-26T03:30:00.000Z',
    confirmedEndUtc: '2026-11-26T04:00:00.000Z',
    confirmedOccupiedUntilUtc: '2026-11-26T04:05:00.000Z',
    durationMinutes: 30,
    bufferMinutes: 5,
    approvedBy: 'owner-id',
    approvedAt: '2026-11-25T10:00:00.000Z',
    calendarStatus: 'synced',
    calendarEventId: 'calendar-event-id',
    meetStatus: 'generated',
    meetUrl: validMeetUrl,
    ownerTimezone: 'Asia/Kolkata',
    confirmedOwnerLocalDate: '2026-11-26',
    confirmedOwnerLocalTime: '09:00',
    clientTimezone: 'Europe/Berlin',
    confirmedClientLocalDate: '2026-11-26',
    confirmedClientLocalTime: '04:30',
  });
  assert.deepEqual(valid, { valid: true, errors: [] });

  const invalid = validateConfirmedBookingInvariants({
    businessStatus: 'confirmed',
    confirmedStartUtc: '2026-11-26T03:30:00.000Z',
    confirmedEndUtc: '2026-11-26T04:00:00.000Z',
    durationMinutes: 30,
    bufferMinutes: 5,
    approvedBy: null,
    approvedAt: null,
    calendarStatus: 'failed',
    meetStatus: 'not_generated',
    meetUrl: null,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.includes('missing_owner_approval'));
  assert.ok(invalid.errors.includes('missing_calendar_confirmation'));
  assert.ok(invalid.errors.includes('missing_meet_confirmation'));
});

test('completed status is never inferred from elapsed time', () => {
  assert.equal(shouldAutoCompleteExpiredConsultation(), false);
});
