import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateOwnerAvailabilitySlots,
  getReservationLifecycleAction,
  validateSelectedSlot,
} from '../src/lib/availability.ts';
import { consultationConfig } from '../src/lib/consultation-config.ts';

const now = new Date('2026-11-25T00:00:00Z');

function illustrativeConfig(overrides = {}) {
  return {
    ...consultationConfig,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    appointmentStartLocal: '09:00',
    appointmentEndLocal: '22:00',
    ...overrides,
  };
}

test('owner slots are generated in IST and displayed in the client timezone', () => {
  const slots = generateOwnerAvailabilitySlots({
    config: illustrativeConfig(),
    now,
    clientTimezone: 'Europe/Berlin',
  });

  const first = slots[0];
  assert.ok(first);
  assert.equal(first.startUtcISO, '2026-11-26T03:30:00.000Z');
  assert.equal(first.ownerDate, '2026-11-26');
  assert.equal(first.ownerStartTime, '09:00');
  assert.equal(first.ownerEndTime, '09:30');
  assert.equal(first.clientDate, '2026-11-26');
  assert.equal(first.clientStartTime, '04:30');
  assert.equal(first.occupiedUntilUtcISO, '2026-11-26T04:05:00.000Z');
});

test('slot generation respects the 5-minute buffer and full owner window', () => {
  const slots = generateOwnerAvailabilitySlots({
    config: illustrativeConfig(),
    now,
  });

  assert.equal(
    slots.some((slot) => slot.ownerStartTime === '21:30'),
    false,
  );
  assert.equal(
    slots.some((slot) => slot.ownerStartTime === '21:00'),
    true,
  );
});

test('reserved ranges conflict through the buffer boundary only when overlapping', () => {
  const config = illustrativeConfig();
  const selectedSlotUtcISO = '2026-11-26T03:30:00.000Z';

  const conflicting = validateSelectedSlot({
    selectedSlotUtcISO,
    config,
    now,
    existingRanges: [
      {
        start: new Date('2026-11-26T04:00:00Z'),
        end: new Date('2026-11-26T04:30:00Z'),
      },
    ],
  });
  assert.equal(conflicting.valid, false);
  assert.equal(conflicting.error, 'conflict');

  const adjacent = validateSelectedSlot({
    selectedSlotUtcISO,
    config,
    now,
    existingRanges: [
      {
        start: new Date('2026-11-26T04:05:00Z'),
        end: new Date('2026-11-26T04:35:00Z'),
      },
    ],
  });
  assert.equal(adjacent.valid, true);
});

test('appointments outside owner availability are rejected', () => {
  const result = validateSelectedSlot({
    selectedSlotUtcISO: '2026-11-26T17:30:00.000Z',
    config: illustrativeConfig(),
    now,
  });

  assert.equal(result.valid, false);
  assert.equal(result.error, 'outside_owner_availability');
});

test('holidays and blocked dates remove owner availability', () => {
  const config = illustrativeConfig({
    holidays: ['2026-11-26'],
    blockedDates: ['2026-11-27'],
  });

  assert.equal(
    generateOwnerAvailabilitySlots({ config, now }).some(
      (slot) => slot.ownerDate === '2026-11-26' || slot.ownerDate === '2026-11-27',
    ),
    false,
  );
});

test('client timezone is preserved for previous-day display', () => {
  const slot = generateOwnerAvailabilitySlots({
    config: illustrativeConfig(),
    now,
    clientTimezone: 'America/Los_Angeles',
  })[0];

  assert.equal(slot.clientDate, '2026-11-25');
  assert.equal(slot.clientStartTime, '19:30');
  assert.equal(slot.clientTimezone, 'America/Los_Angeles');
});

test('disabled public booking generates no slots', () => {
  assert.deepEqual(
    generateOwnerAvailabilitySlots({
      config: consultationConfig,
      now,
    }),
    [],
  );

  assert.equal(
    validateSelectedSlot({
      selectedSlotUtcISO: '2026-11-26T03:30:00.000Z',
      config: consultationConfig,
      now,
    }).valid,
    false,
  );
});

test('enabled date override takes precedence on a normally unavailable weekday', () => {
  const config = illustrativeConfig({
    workingDays: [1],
    dateOverrides: [
      {
        date: '2026-11-26',
        isAvailable: true,
        startLocal: '10:00',
        endLocal: '12:00',
      },
    ],
  });

  const slots = generateOwnerAvailabilitySlots({ config, now });
  const overrideSlot = slots.find(
    (slot) => slot.ownerDate === '2026-11-26' && slot.ownerStartTime === '10:00',
  );
  assert.ok(overrideSlot);
  assert.equal(overrideSlot.ownerEndTime, '10:30');

  assert.equal(
    validateSelectedSlot({
      selectedSlotUtcISO: overrideSlot.startUtcISO,
      config,
      now,
    }).valid,
    true,
  );
});

test('unavailable date override blocks a normally working weekday', () => {
  const config = illustrativeConfig({
    dateOverrides: [{ date: '2026-11-26', isAvailable: false }],
  });

  assert.equal(
    generateOwnerAvailabilitySlots({ config, now }).some(
      (slot) => slot.ownerDate === '2026-11-26',
    ),
    false,
  );
});

test('reservation lifecycle preserves the original hold until workflows succeed', () => {
  assert.equal(
    getReservationLifecycleAction({
      currentStatus: 'confirmed',
      calendarOutcomeResolved: false,
      workflowSucceeded: false,
      rescheduleOutcome: 'none',
    }),
    'preserve',
  );
  assert.equal(
    getReservationLifecycleAction({
      currentStatus: 'confirmed',
      calendarOutcomeResolved: true,
      workflowSucceeded: false,
      rescheduleOutcome: 'proposed',
    }),
    'preserve',
  );
  assert.equal(
    getReservationLifecycleAction({
      currentStatus: 'reschedule_proposed',
      calendarOutcomeResolved: true,
      workflowSucceeded: false,
      rescheduleOutcome: 'rejected',
    }),
    'preserve',
  );
  assert.equal(
    getReservationLifecycleAction({
      currentStatus: 'reschedule_proposed',
      calendarOutcomeResolved: true,
      workflowSucceeded: true,
      rescheduleOutcome: 'accepted',
    }),
    'replace',
  );
  assert.equal(
    getReservationLifecycleAction({
      currentStatus: 'cancelled',
      calendarOutcomeResolved: true,
      workflowSucceeded: true,
      rescheduleOutcome: 'none',
    }),
    'release',
  );
});
