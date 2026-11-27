import 'server-only';
import {
  GOOGLE_FREE_BUSY_ENDPOINT,
  GOOGLE_OAUTH_ENV_KEYS,
} from './oauth-config.ts';
import {
  createGoogleTokenProvider,
  type GoogleAccessTokenProvider,
} from './token-provider.ts';
import {
  classifyCalendarHttpStatus,
  classifyCalendarNetworkFailure,
} from './calendar-error-policy.ts';
import type { TimeRange } from '../../lib/availability.ts';

export class GoogleCalendarFreeBusyError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleCalendarFreeBusyError';
  }
}

function readGoogleCalendarErrorReason(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'provider_error';
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return 'provider_error';
  const errors = (error as { errors?: unknown }).errors;
  if (Array.isArray(errors) && errors.length > 0) {
    const first = errors[0];
    if (first && typeof first === 'object') {
      const reason = (first as { reason?: unknown }).reason;
      if (typeof reason === 'string' && reason.trim()) return reason;
    }
  }
  return 'provider_error';
}

function parseBusyInterval(item: unknown): { startMs: number; endMs: number } {
  if (!item || typeof item !== 'object') {
    throw new GoogleCalendarFreeBusyError('free_busy_interval_invalid');
  }
  const start = (item as { start?: unknown }).start;
  const end = (item as { end?: unknown }).end;
  if (
    typeof start !== 'string' ||
    typeof end !== 'string' ||
    !start.trim() ||
    !end.trim()
  ) {
    throw new GoogleCalendarFreeBusyError('free_busy_interval_invalid');
  }
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  if (
    !Number.isFinite(startMs) ||
    !Number.isFinite(endMs) ||
    endMs <= startMs
  ) {
    throw new GoogleCalendarFreeBusyError('free_busy_interval_invalid');
  }
  return { startMs, endMs };
}

export async function getGoogleBusyRanges(input: {
  env: Record<string, string | undefined>;
  timeMin: Date;
  timeMax: Date;
  calendarId?: string;
  fetchImpl?: typeof globalThis.fetch;
  tokenProvider?: GoogleAccessTokenProvider;
}): Promise<TimeRange[]> {
  const timeMinMs = input.timeMin.getTime();
  const timeMaxMs = input.timeMax.getTime();
  if (
    !Number.isFinite(timeMinMs) ||
    !Number.isFinite(timeMaxMs) ||
    timeMaxMs <= timeMinMs
  ) {
    throw new GoogleCalendarFreeBusyError('invalid_free_busy_window');
  }

  const calendarId = (
    input.calendarId ??
    input.env[GOOGLE_OAUTH_ENV_KEYS.calendarId] ??
    'primary'
  ).trim();
  if (
    !calendarId ||
    calendarId.length > 320 ||
    /[\r\n\u0000-\u001f\u007f]/.test(calendarId)
  ) {
    throw new GoogleCalendarFreeBusyError('invalid_calendar_id');
  }

  if (input.env[GOOGLE_OAUTH_ENV_KEYS.integrationReady] !== 'true') {
    throw new GoogleCalendarFreeBusyError('google_integration_not_ready');
  }

  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await fetchImpl(GOOGLE_FREE_BUSY_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        timeMin: input.timeMin.toISOString(),
        timeMax: input.timeMax.toISOString(),
        items: [{ id: calendarId }],
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleCalendarFreeBusyError(
      classifyCalendarNetworkFailure().code,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || typeof payload !== 'object') {
    const failure = classifyCalendarHttpStatus(
      response.status,
      readGoogleCalendarErrorReason(payload),
    );
    throw new GoogleCalendarFreeBusyError(failure.code);
  }

  const calendars = (payload as { calendars?: unknown }).calendars;
  if (!calendars || typeof calendars !== 'object') {
    throw new GoogleCalendarFreeBusyError('free_busy_response_invalid');
  }
  const entry = (calendars as Record<string, unknown>)[calendarId];
  if (!entry || typeof entry !== 'object') {
    throw new GoogleCalendarFreeBusyError('free_busy_calendar_missing');
  }
  const busy = (entry as { busy?: unknown }).busy;
  if (!Array.isArray(busy)) {
    throw new GoogleCalendarFreeBusyError('free_busy_response_invalid');
  }

  const ranges: TimeRange[] = [];
  for (const item of busy) {
    const interval = parseBusyInterval(item);
    const clampedStart = Math.max(interval.startMs, timeMinMs);
    const clampedEnd = Math.min(interval.endMs, timeMaxMs);
    if (clampedEnd <= clampedStart) continue;
    ranges.push({ start: new Date(clampedStart), end: new Date(clampedEnd) });
  }

  return ranges.sort(
    (a, b) => a.start.getTime() - b.start.getTime(),
  );
}
