import type {
  AvailabilityDateOverride,
  BookingConfiguration,
  ConsultationBusinessStatus,
} from '../types/consultation.ts';
import {
  addDaysToZonedDate,
  canonicalizeIanaTimeZone,
  detectClientTimeZone,
  formatUtcInTimeZone,
  isValidTimeString,
  parseUtcInstant,
  resolveZonedLocalTime,
  validateUtcSchedulingWindow,
} from './timezone.ts';

export type TimeRange = {
  start: Date;
  end: Date;
};

export type AvailabilitySlot = {
  slotId: string;
  ownerTimezone: string;
  clientTimezone: string;
  ownerDate: string;
  ownerStartTime: string;
  ownerEndTime: string;
  clientDate: string;
  clientStartTime: string;
  clientEndTime: string;
  startUtcISO: string;
  endUtcISO: string;
  occupiedUntilUtcISO: string;
};

export function projectAvailabilitySlotToTimeZone(
  slot: AvailabilitySlot,
  timeZone: string,
): AvailabilitySlot {
  const startUtc = parseUtcInstant(slot.startUtcISO);
  const endUtc = parseUtcInstant(slot.endUtcISO);
  const clientTimezone = canonicalizeIanaTimeZone(timeZone) ?? slot.clientTimezone;

  if (!startUtc || !endUtc) return { ...slot, clientTimezone };

  const clientStart = formatUtcInTimeZone(startUtc, clientTimezone);
  const clientEnd = formatUtcInTimeZone(endUtc, clientTimezone);
  if (!clientStart || !clientEnd) return { ...slot, clientTimezone };

  return {
    ...slot,
    clientTimezone,
    clientDate: clientStart.date,
    clientStartTime: clientStart.time,
    clientEndTime: clientEnd.time,
  };
}

export type SlotValidationResult = {
  valid: boolean;
  error?:
    | 'invalid_slot'
    | 'invalid_instant'
    | 'past_date'
    | 'lead_time'
    | 'outside_horizon'
    | 'outside_owner_availability'
    | 'conflict';
  slot?: AvailabilitySlot;
};

export type ReservationLifecycleAction =
  | 'hold'
  | 'preserve'
  | 'release'
  | 'replace';

export type ReservationLifecycleInput = {
  currentStatus: ConsultationBusinessStatus;
  calendarOutcomeResolved: boolean;
  workflowSucceeded: boolean;
  rescheduleOutcome: 'none' | 'proposed' | 'accepted' | 'rejected';
};

export const RESERVATION_STATUSES = [
  'approval_processing',
  'confirmed',
] as const satisfies readonly ConsultationBusinessStatus[];

export function isReservationStatus(
  status: ConsultationBusinessStatus,
): boolean {
  return (RESERVATION_STATUSES as readonly string[]).includes(status);
}

export function getReservationLifecycleAction(
  input: ReservationLifecycleInput,
): ReservationLifecycleAction {
  if (!input.calendarOutcomeResolved) return 'preserve';
  if (input.rescheduleOutcome === 'proposed') return 'preserve';
  if (input.rescheduleOutcome === 'rejected') return 'preserve';
  if (input.rescheduleOutcome === 'accepted' && input.workflowSucceeded) {
    return 'replace';
  }
  if (input.currentStatus === 'cancelled' && input.workflowSucceeded) {
    return 'release';
  }
  return 'hold';
}

export function getEffectiveOccupiedRange(
  startUtc: Date,
  durationMinutes: number,
  bufferMinutes: number,
): TimeRange {
  const totalMinutes = durationMinutes + bufferMinutes;
  return {
    start: new Date(startUtc.getTime()),
    end: new Date(startUtc.getTime() + totalMinutes * 60_000),
  };
}

export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return (
    a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime()
  );
}

export function findConflicts(
  requested: TimeRange,
  existing: readonly TimeRange[],
): TimeRange[] {
  return existing.filter((range) => rangesOverlap(requested, range));
}

function timeToMinutes(value: string): number | null {
  if (!isValidTimeString(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

function minutesToTime(value: number): string {
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function dayOfWeekForDate(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;

  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12),
  ).getUTCDay();
}

function findDateOverride(
  overrides: readonly AvailabilityDateOverride[],
  date: string,
): AvailabilityDateOverride | undefined {
  return overrides.find((override) => override.date === date);
}

type OwnerWindow = {
  startLocal: string;
  endLocal: string;
  explicitlyAvailable: boolean;
};

function getOwnerWindowForDate(
  config: BookingConfiguration,
  date: string,
): OwnerWindow | null {
  if (config.holidays.includes(date) || config.blockedDates.includes(date)) {
    return null;
  }

  const override = findDateOverride(config.dateOverrides, date);
  if (override && override.isAvailable === false) return null;

  const explicitlyAvailable = override?.isAvailable === true;
  const startLocal = override?.startLocal ?? config.appointmentStartLocal;
  const endLocal = override?.endLocal ?? config.appointmentEndLocal;
  if (!startLocal || !endLocal) return null;

  const startMinutes = timeToMinutes(startLocal);
  const endMinutes = timeToMinutes(endLocal);
  if (
    startMinutes === null ||
    endMinutes === null ||
    endMinutes <= startMinutes
  ) {
    return null;
  }

  return { startLocal, endLocal, explicitlyAvailable };
}

function buildAvailabilitySlotForUtc(input: {
  config: BookingConfiguration;
  now: Date;
  selectedUtc: Date;
  ownerDate: string;
  ownerTimezone: string;
  clientTimezone: string;
  window: OwnerWindow;
  busyRanges: readonly TimeRange[];
}): AvailabilitySlot | null {
  const { config, selectedUtc, window } = input;

  if (selectedUtc.getUTCSeconds() !== 0 || selectedUtc.getUTCMilliseconds() !== 0) {
    return null;
  }

  const ownerStart = formatUtcInTimeZone(selectedUtc, input.ownerTimezone);
  if (!ownerStart || ownerStart.date !== input.ownerDate) return null;

  const startMinutes = timeToMinutes(window.startLocal);
  const endMinutes = timeToMinutes(window.endLocal);
  const selectedMinutes = timeToMinutes(ownerStart.time);
  if (
    startMinutes === null ||
    endMinutes === null ||
    selectedMinutes === null ||
    selectedMinutes < startMinutes ||
    (selectedMinutes - startMinutes) % config.slotIntervalMinutes !== 0
  ) {
    return null;
  }

  const windowEnd = resolveZonedLocalTime(
    input.ownerDate,
    window.endLocal,
    input.ownerTimezone,
  );
  if (windowEnd.status !== 'valid') return null;

  const endUtc = new Date(
    selectedUtc.getTime() + config.durationMinutes * 60_000,
  );
  const occupied = getEffectiveOccupiedRange(
    selectedUtc,
    config.durationMinutes,
    config.bufferMinutes,
  );
  if (occupied.end.getTime() > windowEnd.utc.getTime()) return null;

  const windowValidation = validateUtcSchedulingWindow({
    startUtc: selectedUtc,
    now: input.now,
    minLeadMinutes: config.minLeadMinutes,
    bookingHorizonDays: config.bookingHorizonDays,
    ownerTimezone: input.ownerTimezone,
  });
  if (!windowValidation.valid) return null;
  if (findConflicts(occupied, input.busyRanges).length > 0) return null;

  const ownerEnd = formatUtcInTimeZone(endUtc, input.ownerTimezone);
  const clientStart = formatUtcInTimeZone(selectedUtc, input.clientTimezone);
  const clientEnd = formatUtcInTimeZone(endUtc, input.clientTimezone);
  if (!ownerEnd || !clientStart || !clientEnd) return null;

  const startUtcISO = selectedUtc.toISOString();
  return {
    slotId: startUtcISO,
    ownerTimezone: ownerStart.timeZone,
    clientTimezone: clientStart.timeZone,
    ownerDate: ownerStart.date,
    ownerStartTime: ownerStart.time,
    ownerEndTime: ownerEnd.time,
    clientDate: clientStart.date,
    clientStartTime: clientStart.time,
    clientEndTime: clientEnd.time,
    startUtcISO,
    endUtcISO: endUtc.toISOString(),
    occupiedUntilUtcISO: occupied.end.toISOString(),
  };
}

export function generateOwnerAvailabilitySlots(input: {
  config: BookingConfiguration;
  now?: Date;
  clientTimezone?: string;
  existingRanges?: readonly TimeRange[];
  googleBusyRanges?: readonly TimeRange[];
}): AvailabilitySlot[] {
  const config = input.config;
  const now = input.now ?? new Date();
  const ownerTimezone = config.ownerTimezone;
  const clientTimezone = detectClientTimeZone(
    input.clientTimezone,
    config.clientTimezoneFallback,
  );

  if (
    config.durationMinutes <= 0 ||
    config.bufferMinutes < 0 ||
    config.slotIntervalMinutes <= 0 ||
    config.bookingHorizonDays <= 0
  ) {
    return [];
  }

  const ownerNow = formatUtcInTimeZone(now, ownerTimezone);
  if (!ownerNow) return [];

  const busyRanges = [
    ...(input.existingRanges ?? []),
    ...(input.googleBusyRanges ?? []),
  ];
  const slots: AvailabilitySlot[] = [];

  for (let dayOffset = 0; dayOffset <= config.bookingHorizonDays; dayOffset += 1) {
    const date = addDaysToZonedDate(
      ownerNow.date,
      dayOffset,
      ownerTimezone,
    );
    if (!date) continue;

    const weekday = dayOfWeekForDate(date);
    const window = getOwnerWindowForDate(config, date);
    if (!window) continue;
    if (
      !window.explicitlyAvailable &&
      (weekday === null || !config.workingDays.includes(weekday))
    ) {
      continue;
    }

    const windowStart = resolveZonedLocalTime(
      date,
      window.startLocal,
      ownerTimezone,
    );
    if (windowStart.status !== 'valid') continue;

    const startMinutes = timeToMinutes(window.startLocal);
    const endMinutes = timeToMinutes(window.endLocal);
    if (startMinutes === null || endMinutes === null) continue;

    for (
      let candidateMinutes = startMinutes;
      candidateMinutes + config.durationMinutes + config.bufferMinutes <= endMinutes;
      candidateMinutes += config.slotIntervalMinutes
    ) {
      const ownerStartTime = minutesToTime(candidateMinutes);
      const resolvedStart = resolveZonedLocalTime(
        date,
        ownerStartTime,
        ownerTimezone,
      );
      if (resolvedStart.status !== 'valid') continue;

      const slot = buildAvailabilitySlotForUtc({
        config,
        now,
        selectedUtc: resolvedStart.utc,
        ownerDate: date,
        ownerTimezone,
        clientTimezone,
        window,
        busyRanges,
      });
      if (slot) slots.push(slot);
    }
  }

  return slots;
}

export function validateSelectedSlot(input: {
  selectedSlotUtcISO: string;
  config: BookingConfiguration;
  now?: Date;
  existingRanges?: readonly TimeRange[];
  googleBusyRanges?: readonly TimeRange[];
  clientTimezone?: string;
}): SlotValidationResult {
  const selectedUtc = parseUtcInstant(input.selectedSlotUtcISO);
  if (!selectedUtc) return { valid: false, error: 'invalid_slot' };

  const now = input.now ?? new Date();
  const windowValidation = validateUtcSchedulingWindow({
    startUtc: selectedUtc,
    now,
    minLeadMinutes: input.config.minLeadMinutes,
    bookingHorizonDays: input.config.bookingHorizonDays,
    ownerTimezone: input.config.ownerTimezone,
  });
  if (!windowValidation.valid) {
    const error = windowValidation.error;
    if (error === 'past_date' || error === 'lead_time' || error === 'outside_horizon') {
      return { valid: false, error };
    }
    return { valid: false, error: 'invalid_slot' };
  }

  const ownerLocal = formatUtcInTimeZone(
    selectedUtc,
    input.config.ownerTimezone,
  );
  if (!ownerLocal) return { valid: false, error: 'invalid_slot' };

  const weekday = dayOfWeekForDate(ownerLocal.date);
  const window = getOwnerWindowForDate(input.config, ownerLocal.date);
  if (
    !window ||
    (!window.explicitlyAvailable &&
      (weekday === null || !input.config.workingDays.includes(weekday)))
  ) {
    return { valid: false, error: 'outside_owner_availability' };
  }

  const clientTimezone = detectClientTimeZone(
    input.clientTimezone,
    input.config.clientTimezoneFallback,
  );
  const busyRanges = [
    ...(input.existingRanges ?? []),
    ...(input.googleBusyRanges ?? []),
  ];
  const slot = buildAvailabilitySlotForUtc({
    config: input.config,
    now,
    selectedUtc,
    ownerDate: ownerLocal.date,
    ownerTimezone: input.config.ownerTimezone,
    clientTimezone,
    window,
    busyRanges,
  });
  if (!slot) {
    const occupied = getEffectiveOccupiedRange(
      selectedUtc,
      input.config.durationMinutes,
      input.config.bufferMinutes,
    );
    if (findConflicts(occupied, busyRanges).length > 0) {
      return { valid: false, error: 'conflict' };
    }
    return { valid: false, error: 'outside_owner_availability' };
  }

  return { valid: true, slot };
}
