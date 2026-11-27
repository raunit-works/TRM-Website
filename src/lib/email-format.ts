import { absoluteUrl } from './site-config.ts';

export class TimeFormatError extends Error {
  constructor(code: string) {
    super(`time_format_failed:${code}`);
    this.name = 'TimeFormatError';
  }
}

function parseInstant(utcIso: string): Date {
  const date = new Date(utcIso);

  if (!Number.isFinite(date.getTime())) {
    throw new TimeFormatError('invalid_instant');
  }

  return date;
}

function assertTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone });
  } catch {
    throw new TimeFormatError('invalid_timezone');
  }
}

export function getZonedOffsetLabel(utcIso: string, timeZone: string): string {
  const date = parseInstant(utcIso);
  assertTimeZone(timeZone);

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    return parts.find((part) => part.type === 'timeZoneName')?.value ?? 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatZonedDate(utcIso: string, timeZone: string): string {
  const date = parseInstant(utcIso);
  assertTimeZone(timeZone);

  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatZonedTime(utcIso: string, timeZone: string): string {
  const date = parseInstant(utcIso);
  assertTimeZone(timeZone);

  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatZonedDateTime(utcIso: string, timeZone: string): string {
  const dateLabel = formatZonedDate(utcIso, timeZone);
  const timeLabel = formatZonedTime(utcIso, timeZone);
  const offsetLabel = getZonedOffsetLabel(utcIso, timeZone);
  return `${dateLabel}, ${timeLabel} ${timeZone} (${offsetLabel})`;
}

export function formatMeetingWindow(
  startUtcIso: string,
  endUtcIso: string,
  timeZone: string,
): string {
  const dateLabel = formatZonedDate(startUtcIso, timeZone);
  const startTime = formatZonedTime(startUtcIso, timeZone);
  const endTime = formatZonedTime(endUtcIso, timeZone);
  const offsetLabel = getZonedOffsetLabel(startUtcIso, timeZone);
  return `${dateLabel}, ${startTime}–${endTime} ${timeZone} (${offsetLabel})`;
}

export function formatUtcInstant(utcIso: string): string {
  const date = parseInstant(utcIso);
  return `${date.toISOString().replace('T', ' ').replace('.000Z', ' UTC')}`;
}

export function formatDuration(minutes: number): string {
  if (!Number.isInteger(minutes) || minutes <= 0) {
    throw new TimeFormatError('invalid_duration');
  }

  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

export function createOwnerReviewLink(publicReference: string): string {
  if (!/^CON-[0-9A-F]{12}$/.test(publicReference)) {
    throw new TimeFormatError('invalid_reference');
  }

  return absoluteUrl(`/owner/consultations/${publicReference}`);
}

export function createReviewLinkPlaceholder(publicReference: string): string {
  return createOwnerReviewLink(publicReference);
}
