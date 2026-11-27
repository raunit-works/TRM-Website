export const OWNER_SCHEDULING_TIMEZONE = 'Asia/Kolkata';
export const CONSULTATION_TIMEZONE = OWNER_SCHEDULING_TIMEZONE;
export const CLIENT_TIMEZONE_FALLBACK = OWNER_SCHEDULING_TIMEZONE;

export type IstDateTime = {
  date: string;
  time: string;
};

export type ZonedDateTime = {
  date: string;
  time: string;
  timeZone: string;
  offsetMinutes: number;
};

export type ZonedLocalResolution =
  | { status: 'valid'; utc: Date; timeZone: string }
  | { status: 'ambiguous'; utcs: readonly Date[]; timeZone: string }
  | { status: 'nonexistent'; timeZone: string }
  | { status: 'invalid' };

export type SchedulingWindowValidation = {
  valid: boolean;
  error?:
    | 'invalid_date_time'
    | 'ambiguous_local_time'
    | 'nonexistent_local_time'
    | 'invalid_instant'
    | 'past_date'
    | 'lead_time'
    | 'outside_horizon';
  requestedUtc?: Date;
};

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const TIMEZONE_ALIASES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Europe/Kiev': 'Europe/Kyiv',
  'US/Alaska': 'America/Anchorage',
  'US/Central': 'America/Chicago',
  'US/Eastern': 'America/New_York',
  'US/Hawaii': 'Pacific/Honolulu',
  'US/Mountain': 'America/Denver',
  'US/Pacific': 'America/Los_Angeles',
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();
const offsetCache = new Map<string, number | null>();

function getFormatter(timeZone: string): Intl.DateTimeFormat | null {
  const cached = formatterCache.get(timeZone);
  if (cached) return cached;

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    formatterCache.set(timeZone, formatter);
    return formatter;
  } catch {
    return null;
  }
}

export function canonicalizeIanaTimeZone(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const alias = TIMEZONE_ALIASES[trimmed] ?? trimmed;
  const formatter = getFormatter(alias);
  if (!formatter) return null;

  const resolved = formatter.resolvedOptions().timeZone || alias;
  const canonical = TIMEZONE_ALIASES[resolved] ?? resolved;
  formatterCache.set(canonical, formatter);
  return canonical;
}

export function isValidIanaTimeZone(value: string | null | undefined): boolean {
  return canonicalizeIanaTimeZone(value) !== null;
}

export function detectClientTimeZone(
  detectedTimeZone: string | null | undefined,
  fallback: string = CLIENT_TIMEZONE_FALLBACK,
): string {
  return canonicalizeIanaTimeZone(detectedTimeZone) ?? fallback;
}

export function detectBrowserTimeZone(
  fallback: string = CLIENT_TIMEZONE_FALLBACK,
): string {
  try {
    return detectClientTimeZone(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      fallback,
    );
  } catch {
    return fallback;
  }
}

export function isValidIstDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const probe = new Date(Date.UTC(year, month - 1, day, 12));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function isValidTimeString(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

function readZonedParts(value: Date, timeZone: string): ZonedParts | null {
  const formatter = getFormatter(timeZone);
  if (!formatter) return null;

  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(value)) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }

  if (
    !values.year ||
    !values.month ||
    !values.day ||
    !values.hour ||
    !values.minute ||
    !values.second
  ) {
    return null;
  }

  const hour = values.hour === '24' ? '00' : values.hour;
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

export function getTimeZoneOffsetMinutesAtUtc(
  timeZone: string,
  instant: Date,
): number | null {
  const parts = readZonedParts(instant, timeZone);
  if (!parts) return null;

  const naiveUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const wholeSecondUtc = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((naiveUtc - wholeSecondUtc) / 60_000);
}

function getCachedOffsetMinutesAtUtc(
  timeZone: string,
  instant: Date,
): number | null {
  const key = `${timeZone}:${Math.floor(instant.getTime() / 3_600_000)}`;
  if (offsetCache.has(key)) return offsetCache.get(key) ?? null;

  const offset = getTimeZoneOffsetMinutesAtUtc(timeZone, instant);
  offsetCache.set(key, offset);
  return offset;
}

export function formatUtcInTimeZone(
  value: Date,
  timeZone: string,
): ZonedDateTime | null {
  const canonical = canonicalizeIanaTimeZone(timeZone);
  if (!canonical || !Number.isFinite(value.getTime())) return null;

  const parts = readZonedParts(value, canonical);
  if (!parts) return null;

  const offsetMinutes = getTimeZoneOffsetMinutesAtUtc(canonical, value);
  if (offsetMinutes === null) return null;

  return {
    date: `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`,
    time: `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
    timeZone: canonical,
    offsetMinutes,
  };
}

export function formatUtcInIst(value: Date): IstDateTime | null {
  const formatted = formatUtcInTimeZone(value, CONSULTATION_TIMEZONE);
  return formatted ? { date: formatted.date, time: formatted.time } : null;
}

export function resolveZonedLocalTime(
  date: string,
  time: string,
  timeZone: string,
): ZonedLocalResolution {
  const canonical = canonicalizeIanaTimeZone(timeZone);
  if (!canonical || !isValidIstDateString(date) || !isValidTimeString(time)) {
    return { status: 'invalid' };
  }

  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  if (!Number.isFinite(naiveUtc)) return { status: 'invalid' };

  const offsets = new Set<number>([0]);
  for (let minutes = -18 * 60; minutes <= 18 * 60; minutes += 60) {
    const offset = getCachedOffsetMinutesAtUtc(
      canonical,
      new Date(naiveUtc + minutes * 60_000),
    );
    if (offset !== null) offsets.add(offset);
  }

  const candidates: Date[] = [];
  for (const offset of offsets) {
    const candidate = new Date(naiveUtc - offset * 60_000);
    const parts = readZonedParts(candidate, canonical);
    if (!parts) continue;

    const matches =
      parts.year === year &&
      parts.month === month &&
      parts.day === day &&
      parts.hour === hour &&
      parts.minute === minute &&
      parts.second === 0;

    if (!matches) continue;

    const candidateIso = candidate.toISOString();
    if (!candidates.some((item) => item.toISOString() === candidateIso)) {
      candidates.push(candidate);
    }
  }

  candidates.sort((a, b) => a.getTime() - b.getTime());

  if (candidates.length === 0) return { status: 'nonexistent', timeZone: canonical };
  if (candidates.length === 1) {
    return { status: 'valid', utc: candidates[0], timeZone: canonical };
  }
  return { status: 'ambiguous', utcs: candidates, timeZone: canonical };
}

export function zonedIstToUtc(date: string, time: string): Date | null {
  const resolved = resolveZonedLocalTime(date, time, CONSULTATION_TIMEZONE);
  return resolved.status === 'valid' ? resolved.utc : null;
}

export function parseUtcInstant(value: string | Date): Date | null {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value : null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/.exec(
    value,
  );
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const milliseconds = match[7] ? Number(match[7].padEnd(3, '0')) : 0;

  const instant = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second, milliseconds),
  );

  const expected = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}.${String(milliseconds).padStart(3, '0')}Z`;
  return instant.toISOString() === expected ? instant : null;
}

export function addDaysToZonedDate(
  date: string,
  days: number,
  timeZone: string,
): string | null {
  if (!isValidIstDateString(date) || !Number.isInteger(days)) return null;
  if (!isValidIanaTimeZone(timeZone)) return null;

  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days, 12));
  if (!Number.isFinite(shifted.getTime())) return null;

  return shifted.toISOString().slice(0, 10);
}

export function addDaysToIstDate(date: string, days: number): string | null {
  return addDaysToZonedDate(date, days, CONSULTATION_TIMEZONE);
}

export function getIstNow(now: Date = new Date()): IstDateTime | null {
  return formatUtcInIst(now);
}

export function validateUtcSchedulingWindow(input: {
  startUtc: string | Date;
  now?: Date;
  minLeadMinutes?: number;
  bookingHorizonDays?: number;
  ownerTimezone?: string;
}): SchedulingWindowValidation {
  const now = input.now ?? new Date();
  const ownerTimezone = input.ownerTimezone ?? CONSULTATION_TIMEZONE;
  const minLeadMinutes = input.minLeadMinutes ?? 1440;
  const bookingHorizonDays = input.bookingHorizonDays ?? 30;
  const requestedUtc = parseUtcInstant(input.startUtc);

  if (!requestedUtc) return { valid: false, error: 'invalid_instant' };

  const nowLocal = formatUtcInTimeZone(now, ownerTimezone);
  const requestedLocal = formatUtcInTimeZone(requestedUtc, ownerTimezone);
  if (!nowLocal || !requestedLocal) {
    return { valid: false, error: 'invalid_instant' };
  }

  if (requestedLocal.date < nowLocal.date) {
    return { valid: false, error: 'past_date', requestedUtc };
  }

  const earliestAllowed = new Date(now.getTime() + minLeadMinutes * 60_000);
  if (requestedUtc.getTime() < earliestAllowed.getTime()) {
    return { valid: false, error: 'lead_time', requestedUtc };
  }

  const latestDate = addDaysToZonedDate(
    nowLocal.date,
    bookingHorizonDays,
    ownerTimezone,
  );
  if (!latestDate || requestedLocal.date > latestDate) {
    return { valid: false, error: 'outside_horizon', requestedUtc };
  }

  return { valid: true, requestedUtc };
}

export function validateSchedulingWindow(input: {
  date: string;
  time: string;
  now?: Date;
  minLeadMinutes?: number;
  bookingHorizonDays?: number;
  timeZone?: string;
}): SchedulingWindowValidation {
  const timeZone = input.timeZone ?? CONSULTATION_TIMEZONE;
  const resolved = resolveZonedLocalTime(input.date, input.time, timeZone);

  if (resolved.status === 'ambiguous') {
    return { valid: false, error: 'ambiguous_local_time' };
  }
  if (resolved.status === 'nonexistent') {
    return { valid: false, error: 'nonexistent_local_time' };
  }
  if (resolved.status === 'invalid') {
    return { valid: false, error: 'invalid_date_time' };
  }

  return validateUtcSchedulingWindow({
    startUtc: resolved.utc,
    now: input.now,
    minLeadMinutes: input.minLeadMinutes,
    bookingHorizonDays: input.bookingHorizonDays,
    ownerTimezone: timeZone,
  });
}
