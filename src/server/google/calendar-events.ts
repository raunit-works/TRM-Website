import 'server-only';
import {
  GOOGLE_CALENDAR_EVENTS_API_BASE,
  GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
  GOOGLE_OAUTH_ENV_KEYS,
} from './oauth-config.ts';
import {
  createGoogleTokenProvider,
  type GoogleAccessTokenProvider,
} from './token-provider.ts';
import {
  classifyCalendarHttpStatus,
  classifyCalendarNetworkFailure,
  sanitiseGoogleCalendarReason,
} from './calendar-error-policy.ts';
import { getGoogleBusyRanges } from './calendar-freebusy.ts';
import { rangesOverlap, type TimeRange } from '../../lib/availability.ts';
import { assertSafeEmail } from '../../lib/email-security.ts';
import { isValidMeetUrl } from '../../lib/consultation-states.ts';

export class GoogleCalendarEventsError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleCalendarEventsError';
  }
}

export const GOOGLE_EVENT_ID_PATTERN = /^[0-9a-v]{5,1024}$/;

export type GoogleCalendarEventMetadata = {
  consultationReference?: string;
  enquiryReference?: string;
  clientEventId?: string;
};

export type GoogleCalendarEventInput = {
  env: Record<string, string | undefined>;
  eventId: string;
  clientEventId: string;
  consultationReference: string;
  enquiryReference: string;
  clientEmail: string;
  clientName: string;
  serviceLabels: readonly string[];
  start: Date;
  end: Date;
  occupiedUntil: Date;
  ownerTimezone: string;
  clientTimezone: string;
  calendarId?: string;
  fetchImpl?: typeof globalThis.fetch;
  tokenProvider?: GoogleAccessTokenProvider;
};

export type GoogleCalendarLookupInput = {
  env: Record<string, string | undefined>;
  eventId: string;
  calendarId?: string;
  expectedMetadata?: GoogleCalendarEventMetadata;
  fetchImpl?: typeof globalThis.fetch;
  tokenProvider?: GoogleAccessTokenProvider;
};

export type GoogleCalendarEventResult = {
  providerEventId: string;
  meetUrl: string;
  htmlLink: string | null;
};

export type GoogleConferenceStatus = 'success' | 'pending' | 'failure' | 'unavailable';

export type GoogleCalendarEventState = {
  eventId: string;
  providerEventId: string;
  meetUrl: string | null;
  conferenceStatus: GoogleConferenceStatus;
  htmlLink: string | null;
};

export type GoogleCalendarEventMutationInput = GoogleCalendarLookupInput & {
  start: Date;
  end: Date;
};

export type GoogleCalendarEventCancellationResult = {
  eventId: string;
  status: 'cancelled';
};

export type GoogleCalendarRetryOptions = {
  maxAttempts?: number;
  sleepImpl?: (milliseconds: number) => Promise<void>;
  jitterImpl?: (attempt: number) => number;
  verifyBeforeAttempt?: () => Promise<void>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value: string, code: string): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new GoogleCalendarEventsError(code);
  }
  return value;
}

export function assertGoogleEventId(value: unknown, code = 'calendar_invalid_event_id'): string {
  if (typeof value !== 'string' || !GOOGLE_EVENT_ID_PATTERN.test(value)) {
    throw new GoogleCalendarEventsError(code);
  }
  return value;
}

function assertSafeText(value: unknown, code: string, maxLength: number): string {
  if (
    typeof value !== 'string' ||
    value.trim().length < 1 ||
    value.length > maxLength ||
    /[\r\n\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new GoogleCalendarEventsError(code);
  }
  return value.trim();
}

function assertTimeZone(value: unknown, code: string): string {
  const timezone = assertSafeText(value, code, 64);
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date(0));
  } catch {
    throw new GoogleCalendarEventsError(code);
  }
  return timezone;
}

function assertWindow(start: Date, end: Date, occupiedUntil?: Date): void {
  if (
    !(start instanceof Date) ||
    !(end instanceof Date) ||
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end.getTime() <= start.getTime()
  ) {
    throw new GoogleCalendarEventsError('calendar_invalid_window');
  }
  if (occupiedUntil !== undefined) {
    if (
      !(occupiedUntil instanceof Date) ||
      !Number.isFinite(occupiedUntil.getTime()) ||
      occupiedUntil.getTime() < end.getTime()
    ) {
      throw new GoogleCalendarEventsError('calendar_invalid_buffered_window');
    }
  }
}

function readMaxAttempts(
  value: number | undefined,
  code: string,
  defaultValue: number,
): number {
  if (value === undefined) return defaultValue;
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new GoogleCalendarEventsError(code);
  }
  return value;
}

function readSleepImpl(
  sleepImpl: ((milliseconds: number) => Promise<void>) | undefined,
): (milliseconds: number) => Promise<void> {
  return (
    sleepImpl ??
    (async (milliseconds) => {
      await new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
    })
  );
}

function readJitterImpl(
  jitterImpl: ((attempt: number) => number) | undefined,
): (attempt: number) => number {
  return (
    jitterImpl ??
    (() => Math.floor(Math.random() * 250))
  );
}

function retryDelay(attempt: number, jitterImpl: (attempt: number) => number): number {
  const base = Math.min(4000, 500 * 2 ** (attempt - 1));
  const jitter = Math.max(0, Math.min(250, Math.floor(jitterImpl(attempt))));
  return base + jitter;
}

function errorCode(error: unknown): string | null {
  return error instanceof GoogleCalendarEventsError ? error.message : null;
}

function isRetryableCalendarFailure(code: string | null): boolean {
  return code === 'calendar_rate_limited' || code === 'calendar_backend_error';
}

function isAmbiguousCalendarFailure(code: string | null): boolean {
  return code === 'calendar_network_failure' || code === 'calendar_request_timeout';
}

function readCalendarId(input: {
  env: Record<string, string | undefined>;
  calendarId?: string;
}): string {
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
    throw new GoogleCalendarEventsError('calendar_invalid_id');
  }
  return calendarId;
}

function requireIntegrationReady(env: Record<string, string | undefined>): void {
  if (env[GOOGLE_OAUTH_ENV_KEYS.integrationReady] !== 'true') {
    throw new GoogleCalendarEventsError('google_integration_not_ready');
  }
}

function readEventReason(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'provider_error';
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return 'provider_error';
  const errors = (error as { errors?: unknown }).errors;
  if (Array.isArray(errors) && errors.length > 0) {
    const first = errors[0];
    if (first && typeof first === 'object') {
      const reason = (first as { reason?: unknown }).reason;
      return sanitiseGoogleCalendarReason(reason);
    }
  }
  return 'provider_error';
}

function parseEventTime(value: unknown, code: string): Date {
  if (!value || typeof value !== 'object') {
    throw new GoogleCalendarEventsError(code);
  }
  const dateTime = (value as { dateTime?: unknown }).dateTime;
  if (typeof dateTime !== 'string' || !dateTime.trim()) {
    throw new GoogleCalendarEventsError(code);
  }
  const parsed = new Date(dateTime);
  if (!Number.isFinite(parsed.getTime())) {
    throw new GoogleCalendarEventsError(code);
  }
  return parsed;
}

function readMeetUrl(payload: Record<string, unknown>): string | null {
  const hangoutLink = payload.hangoutLink;
  if (typeof hangoutLink === 'string' && isValidMeetUrl(hangoutLink)) {
    return hangoutLink;
  }
  const conferenceData = payload.conferenceData;
  if (!conferenceData || typeof conferenceData !== 'object') return null;
  const entryPoints = (conferenceData as { entryPoints?: unknown }).entryPoints;
  if (!Array.isArray(entryPoints)) return null;
  for (const candidate of entryPoints) {
    if (!candidate || typeof candidate !== 'object') continue;
    const entry = candidate as { entryPointType?: unknown; uri?: unknown };
    if (
      entry.entryPointType === 'video' &&
      typeof entry.uri === 'string' &&
      isValidMeetUrl(entry.uri)
    ) {
      return entry.uri;
    }
  }
  return null;
}

function readConferenceStatus(
  body: Record<string, unknown>,
  meetUrl: string | null,
): GoogleConferenceStatus {
  const conferenceData = body.conferenceData;
  if (!conferenceData || typeof conferenceData !== 'object') {
    return meetUrl ? 'success' : 'unavailable';
  }
  const createRequest = (conferenceData as { createRequest?: unknown }).createRequest;
  if (!createRequest || typeof createRequest !== 'object') {
    return meetUrl ? 'success' : 'unavailable';
  }
  const status = (createRequest as { status?: unknown }).status;
  if (!status || typeof status !== 'object') {
    return meetUrl ? 'success' : 'unavailable';
  }
  const statusCode = (status as { statusCode?: unknown }).statusCode;
  if (statusCode === 'pending') return 'pending';
  if (statusCode === 'failure') return 'failure';
  if (statusCode === 'success') return meetUrl ? 'success' : 'unavailable';
  return meetUrl ? 'success' : 'unavailable';
}

function assertEventStatus(body: Record<string, unknown>): void {
  const status = body.status;
  if (status === 'cancelled') {
    throw new GoogleCalendarEventsError('calendar_event_cancelled');
  }
  if (status !== undefined && status !== 'confirmed' && status !== 'tentative') {
    throw new GoogleCalendarEventsError('calendar_event_status_invalid');
  }
}

function assertEventMetadata(
  body: Record<string, unknown>,
  expected: GoogleCalendarEventMetadata | undefined,
): void {
  if (!expected || Object.keys(expected).length === 0) return;
  const properties = body.extendedProperties;
  if (!properties || typeof properties !== 'object') {
    throw new GoogleCalendarEventsError('calendar_event_ownership_invalid');
  }
  const privateProperties = (properties as { private?: unknown }).private;
  if (!privateProperties || typeof privateProperties !== 'object') {
    throw new GoogleCalendarEventsError('calendar_event_ownership_invalid');
  }
  const values = privateProperties as Record<string, unknown>;
  if (values.talkreach_app !== 'consultation') {
    throw new GoogleCalendarEventsError('calendar_event_ownership_invalid');
  }
  const metadataKeys = {
    consultationReference: 'consultation_reference',
    enquiryReference: 'enquiry_reference',
    clientEventId: 'client_event_id',
  } as const;
  for (const [key, value] of Object.entries(expected)) {
    const bodyKey = metadataKeys[key as keyof typeof metadataKeys] ?? key;
    if (typeof value === 'string' && values[bodyKey] !== value) {
      throw new GoogleCalendarEventsError('calendar_event_ownership_mismatch');
    }
  }
}

function parseEventState(
  payload: unknown,
  expected: {
    eventId: string;
    start: Date | null;
    end: Date | null;
    metadata?: GoogleCalendarEventMetadata;
  },
): GoogleCalendarEventState {
  if (!payload || typeof payload !== 'object') {
    throw new GoogleCalendarEventsError('calendar_event_response_invalid');
  }
  const body = payload as Record<string, unknown>;
  const providerEventId = assertGoogleEventId(body.id, 'calendar_event_id_invalid');
  if (providerEventId !== expected.eventId) {
    throw new GoogleCalendarEventsError('calendar_event_id_mismatch');
  }
  assertEventStatus(body);
  assertEventMetadata(body, expected.metadata);

  const start = parseEventTime(body.start, 'calendar_event_start_missing');
  const end = parseEventTime(body.end, 'calendar_event_end_missing');
  if (
    expected.start &&
    expected.end &&
    (start.getTime() !== expected.start.getTime() ||
      end.getTime() !== expected.end.getTime())
  ) {
    throw new GoogleCalendarEventsError('calendar_event_window_mismatch');
  }

  const meetUrl = readMeetUrl(body);
  const htmlLink = typeof body.htmlLink === 'string' ? body.htmlLink : null;

  return {
    eventId: expected.eventId,
    providerEventId,
    meetUrl,
    conferenceStatus: readConferenceStatus(body, meetUrl),
    htmlLink,
  };
}

function eventStateToResult(
  state: GoogleCalendarEventState,
): GoogleCalendarEventResult {
  if (state.conferenceStatus === 'failure') {
    throw new GoogleCalendarEventsError('calendar_conference_failed');
  }
  if (state.conferenceStatus === 'pending') {
    throw new GoogleCalendarEventsError('calendar_meet_link_pending');
  }
  if (!state.meetUrl) {
    throw new GoogleCalendarEventsError('calendar_meet_link_missing');
  }
  return {
    providerEventId: state.providerEventId,
    meetUrl: state.meetUrl,
    htmlLink: state.htmlLink,
  };
}

function parseEvent(
  payload: unknown,
  expected: {
    eventId: string;
    start: Date | null;
    end: Date | null;
    metadata?: GoogleCalendarEventMetadata;
  },
): GoogleCalendarEventResult {
  return eventStateToResult(parseEventState(payload, expected));
}

function eventUrl(calendarId: string, eventId: string | null): string {
  const base = `${GOOGLE_CALENDAR_EVENTS_API_BASE}/${encodeURIComponent(calendarId)}/events`;
  return eventId ? `${base}/${encodeURIComponent(eventId)}` : base;
}

function createEventUrl(calendarId: string): string {
  const url = new URL(eventUrl(calendarId, null));
  url.searchParams.set('conferenceDataVersion', '1');
  url.searchParams.set('sendUpdates', 'none');
  return url.toString();
}

async function readEventStateFromGoogle(input: {
  env: Record<string, string | undefined>;
  eventId: string;
  calendarId: string;
  accessToken: string;
  fetchImpl: typeof globalThis.fetch;
  expected: { start: Date | null; end: Date | null; metadata?: GoogleCalendarEventMetadata };
}): Promise<GoogleCalendarEventState> {
  let response: Response;
  try {
    response = await input.fetchImpl(eventUrl(input.calendarId, input.eventId), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleCalendarEventsError(
      classifyCalendarNetworkFailure().code,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 404) {
    throw new GoogleCalendarEventsError('calendar_event_not_found');
  }
  if (!response.ok || !payload || typeof payload !== 'object') {
    const failure = classifyCalendarHttpStatus(
      response.status,
      readEventReason(payload),
    );
    throw new GoogleCalendarEventsError(failure.code);
  }

  return parseEventState(payload, {
    eventId: input.eventId,
    start: input.expected.start,
    end: input.expected.end,
    metadata: input.expected.metadata,
  });
}

async function readEventFromGoogle(input: {
  env: Record<string, string | undefined>;
  eventId: string;
  calendarId: string;
  accessToken: string;
  fetchImpl: typeof globalThis.fetch;
  expected: { start: Date | null; end: Date | null; metadata?: GoogleCalendarEventMetadata };
}): Promise<GoogleCalendarEventResult> {
  return eventStateToResult(await readEventStateFromGoogle(input));
}

export function buildCalendarEventBody(input: {
  eventId: string;
  clientEventId: string;
  consultationReference: string;
  enquiryReference: string;
  clientEmail: string;
  clientName: string;
  serviceLabels: readonly string[];
  start: Date;
  end: Date;
  ownerTimezone: string;
  clientTimezone: string;
}): Record<string, unknown> {
  const eventId = assertGoogleEventId(input.eventId);
  const clientEventId = assertUuid(input.clientEventId, 'calendar_invalid_client_event_id');
  const consultationReference = assertSafeText(
    input.consultationReference,
    'calendar_invalid_consultation_reference',
    64,
  );
  const enquiryReference = assertSafeText(
    input.enquiryReference,
    'calendar_invalid_enquiry_reference',
    64,
  );
  const clientEmail = assertSafeEmail(input.clientEmail, 'client_email');
  const clientName = assertSafeText(input.clientName, 'calendar_invalid_client_name', 200);
  const services = input.serviceLabels.map((label) =>
    assertSafeText(label, 'calendar_invalid_service_label', 120),
  );
  const ownerTimezone = assertTimeZone(input.ownerTimezone, 'calendar_invalid_owner_timezone');
  const clientTimezone = assertTimeZone(input.clientTimezone, 'calendar_invalid_client_timezone');
  assertWindow(input.start, input.end);

  return {
    id: eventId,
    summary: `TalkReach Media consultation ${consultationReference}`,
    description: [
      `Enquiry reference: ${enquiryReference}`,
      `Consultation reference: ${consultationReference}`,
      `Services: ${services.join(', ')}`,
      `Client timezone: ${clientTimezone}`,
    ].join('\n'),
    start: {
      dateTime: input.start.toISOString(),
      timeZone: ownerTimezone,
    },
    end: {
      dateTime: input.end.toISOString(),
      timeZone: ownerTimezone,
    },
    attendees: [{ email: clientEmail, displayName: clientName }],
    conferenceData: {
      createRequest: {
        requestId: eventId,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
        status: { statusCode: 'success' },
      },
    },
    extendedProperties: {
      private: {
        talkreach_app: 'consultation',
        consultation_reference: consultationReference,
        enquiry_reference: enquiryReference,
        client_event_id: clientEventId,
      },
    },
    guestsCanInviteOthers: false,
    guestsCanModify: false,
    guestsCanSeeOtherGuests: false,
    visibility: 'private',
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 1440 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };
}

export async function getGoogleCalendarEvent(
  input: GoogleCalendarLookupInput,
): Promise<GoogleCalendarEventResult | null> {
  requireIntegrationReady(input.env);
  const eventId = assertGoogleEventId(input.eventId);
  const calendarId = readCalendarId(input);
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();

  try {
    return await readEventFromGoogle({
      env: input.env,
      eventId,
      calendarId,
      accessToken,
      fetchImpl,
      expected: {
        start: null,
        end: null,
        metadata: input.expectedMetadata,
      },
    });
  } catch (error) {
    if (
      error instanceof GoogleCalendarEventsError &&
      (error.message === 'calendar_event_window_mismatch' ||
        error.message === 'calendar_event_ownership_mismatch' ||
        error.message === 'calendar_event_ownership_invalid' ||
        error.message === 'calendar_event_cancelled')
    ) {
      throw error;
    }
    if (
      error instanceof GoogleCalendarEventsError &&
      error.message === 'calendar_event_not_found'
    ) {
      return null;
    }
    throw error;
  }
}

export async function createGoogleCalendarEvent(
  input: GoogleCalendarEventInput,
): Promise<GoogleCalendarEventResult> {
  requireIntegrationReady(input.env);
  const eventId = assertGoogleEventId(input.eventId);
  const calendarId = readCalendarId(input);
  assertWindow(input.start, input.end, input.occupiedUntil);

  const body = buildCalendarEventBody(input);
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();

  let response: Response;
  try {
    response = await fetchImpl(createEventUrl(calendarId), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleCalendarEventsError(
      classifyCalendarNetworkFailure().code,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const expected = {
    start: input.start,
    end: input.end,
    metadata: {
      consultationReference: input.consultationReference,
      enquiryReference: input.enquiryReference,
      clientEventId: input.clientEventId,
    },
  };

  if (response.status === 409) {
    return readEventFromGoogle({
      env: input.env,
      eventId,
      calendarId,
      accessToken,
      fetchImpl,
      expected,
    });
  }

  if (!response.ok || !payload || typeof payload !== 'object') {
    const failure = classifyCalendarHttpStatus(
      response.status,
      readEventReason(payload),
    );
    throw new GoogleCalendarEventsError(failure.code);
  }

  return parseEvent(payload, { eventId, ...expected });
}

export async function assertCalendarWindowClearBeforeCreation(input: {
  env: Record<string, string | undefined>;
  start: Date;
  end: Date;
  occupiedUntil: Date;
  calendarId?: string;
  fetchImpl?: typeof globalThis.fetch;
  tokenProvider?: GoogleAccessTokenProvider;
}): Promise<void> {
  requireIntegrationReady(input.env);
  assertWindow(input.start, input.end, input.occupiedUntil);

  let busy: TimeRange[];
  try {
    busy = await getGoogleBusyRanges({
      env: input.env,
      timeMin: input.start,
      timeMax: input.occupiedUntil,
      calendarId: input.calendarId,
      fetchImpl: input.fetchImpl,
      tokenProvider: input.tokenProvider,
    });
  } catch (error) {
    if (error instanceof Error) {
      throw new GoogleCalendarEventsError(error.message);
    }
    throw error;
  }

  if (
    busy.some((range) =>
      rangesOverlap(
        { start: input.start, end: input.occupiedUntil },
        { start: range.start, end: range.end },
      ),
    )
  ) {
    throw new GoogleCalendarEventsError('calendar_slot_conflict');
  }
}

export async function getGoogleCalendarEventState(
  input: GoogleCalendarLookupInput & {
    expectedStart?: Date;
    expectedEnd?: Date;
  },
): Promise<GoogleCalendarEventState | null> {
  requireIntegrationReady(input.env);
  const eventId = assertGoogleEventId(input.eventId);
  const calendarId = readCalendarId(input);
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();

  try {
    return await readEventStateFromGoogle({
      env: input.env,
      eventId,
      calendarId,
      accessToken,
      fetchImpl,
      expected: {
        start: input.expectedStart ?? null,
        end: input.expectedEnd ?? null,
        metadata: input.expectedMetadata,
      },
    });
  } catch (error) {
    if (
      error instanceof GoogleCalendarEventsError &&
      error.message === 'calendar_event_not_found'
    ) {
      return null;
    }
    throw error;
  }
}

export async function reconcileGoogleMeetConference(
  input: GoogleCalendarLookupInput & {
    expectedStart?: Date;
    expectedEnd?: Date;
  } & GoogleCalendarRetryOptions,
): Promise<GoogleCalendarEventResult> {
  const maxAttempts = readMaxAttempts(
    input.maxAttempts,
    'calendar_invalid_retry_attempts',
    3,
  );
  const sleepImpl = readSleepImpl(input.sleepImpl);
  const jitterImpl = readJitterImpl(input.jitterImpl);

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const state = await getGoogleCalendarEventState(input);
    if (!state) {
      throw new GoogleCalendarEventsError('calendar_event_not_found');
    }
    if (state.conferenceStatus === 'failure') {
      throw new GoogleCalendarEventsError('calendar_conference_failed');
    }
    if (state.meetUrl && state.conferenceStatus === 'success') {
      return eventStateToResult(state);
    }
    if (state.conferenceStatus !== 'pending') {
      throw new GoogleCalendarEventsError('calendar_meet_link_missing');
    }
    if (attempt < maxAttempts) {
      await sleepImpl(retryDelay(attempt, jitterImpl));
    }
  }

  throw new GoogleCalendarEventsError('calendar_meet_link_pending');
}

export async function createGoogleCalendarEventWithRetry(
  input: GoogleCalendarEventInput & GoogleCalendarRetryOptions,
): Promise<GoogleCalendarEventResult> {
  const maxAttempts = readMaxAttempts(
    input.maxAttempts,
    'calendar_invalid_retry_attempts',
    3,
  );
  const sleepImpl = readSleepImpl(input.sleepImpl);
  const jitterImpl = readJitterImpl(input.jitterImpl);
  const expectedMetadata = {
    consultationReference: input.consultationReference,
    enquiryReference: input.enquiryReference,
    clientEventId: input.clientEventId,
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (input.verifyBeforeAttempt) {
      await input.verifyBeforeAttempt();
    }

    if (attempt > 1) {
      const prior = await getGoogleCalendarEventState({
        env: input.env,
        eventId: input.eventId,
        calendarId: input.calendarId,
        expectedMetadata,
        expectedStart: input.start,
        expectedEnd: input.end,
        fetchImpl: input.fetchImpl,
        tokenProvider: input.tokenProvider,
      });
      if (prior) {
        if (prior.conferenceStatus === 'failure') {
          throw new GoogleCalendarEventsError('calendar_conference_failed');
        }
        if (prior.meetUrl && prior.conferenceStatus === 'success') {
          return eventStateToResult(prior);
        }
        if (prior.conferenceStatus === 'pending') {
          return await reconcileGoogleMeetConference({
            env: input.env,
            eventId: input.eventId,
            calendarId: input.calendarId,
            expectedMetadata,
            expectedStart: input.start,
            expectedEnd: input.end,
            maxAttempts,
            sleepImpl,
            jitterImpl,
            fetchImpl: input.fetchImpl,
            tokenProvider: input.tokenProvider,
          });
        }
      }
    }

    await assertCalendarWindowClearBeforeCreation(input);

    try {
      return await createGoogleCalendarEvent(input);
    } catch (error) {
      const code = errorCode(error);
      if (code === 'calendar_meet_link_pending') {
        return await reconcileGoogleMeetConference({
          env: input.env,
          eventId: input.eventId,
          calendarId: input.calendarId,
          expectedMetadata,
          expectedStart: input.start,
          expectedEnd: input.end,
          maxAttempts,
          sleepImpl,
          jitterImpl,
          fetchImpl: input.fetchImpl,
          tokenProvider: input.tokenProvider,
        });
      }
      if (isRetryableCalendarFailure(code)) {
        if (attempt === maxAttempts) throw error;
        await sleepImpl(retryDelay(attempt, jitterImpl));
        continue;
      }
      if (isAmbiguousCalendarFailure(code)) {
        const existing = await getGoogleCalendarEventState({
          env: input.env,
          eventId: input.eventId,
          calendarId: input.calendarId,
          expectedMetadata,
          expectedStart: input.start,
          expectedEnd: input.end,
          fetchImpl: input.fetchImpl,
          tokenProvider: input.tokenProvider,
        });
        if (existing?.conferenceStatus === 'failure') {
          throw new GoogleCalendarEventsError('calendar_conference_failed');
        }
        if (existing?.meetUrl && existing.conferenceStatus === 'success') {
          return eventStateToResult(existing);
        }
        if (existing?.conferenceStatus === 'pending') {
          return await reconcileGoogleMeetConference({
            env: input.env,
            eventId: input.eventId,
            calendarId: input.calendarId,
            expectedMetadata,
            expectedStart: input.start,
            expectedEnd: input.end,
            maxAttempts,
            sleepImpl,
            jitterImpl,
            fetchImpl: input.fetchImpl,
            tokenProvider: input.tokenProvider,
          });
        }
        if (attempt === maxAttempts) throw error;
        await sleepImpl(retryDelay(attempt, jitterImpl));
        continue;
      }
      throw error;
    }
  }

  throw new GoogleCalendarEventsError('calendar_creation_failed');
}

export async function updateGoogleCalendarEvent(
  input: GoogleCalendarEventMutationInput,
): Promise<GoogleCalendarEventResult> {
  requireIntegrationReady(input.env);
  const eventId = assertGoogleEventId(input.eventId);
  const calendarId = readCalendarId(input);
  assertWindow(input.start, input.end);

  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();

  let response: Response;
  try {
    response = await fetchImpl(eventUrl(calendarId, eventId), {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        start: { dateTime: input.start.toISOString() },
        end: { dateTime: input.end.toISOString() },
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleCalendarEventsError(
      classifyCalendarNetworkFailure().code,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 404) {
    throw new GoogleCalendarEventsError('calendar_event_not_found');
  }
  if (!response.ok || !payload || typeof payload !== 'object') {
    const failure = classifyCalendarHttpStatus(
      response.status,
      readEventReason(payload),
    );
    throw new GoogleCalendarEventsError(failure.code);
  }

  return parseEvent(payload, {
    eventId,
    start: input.start,
    end: input.end,
    metadata: input.expectedMetadata,
  });
}

export async function cancelGoogleCalendarEvent(
  input: GoogleCalendarLookupInput,
): Promise<GoogleCalendarEventCancellationResult> {
  requireIntegrationReady(input.env);
  const eventId = assertGoogleEventId(input.eventId);
  const calendarId = readCalendarId(input);

  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const tokenProvider =
    input.tokenProvider ?? createGoogleTokenProvider({ env: input.env });
  const accessToken = await tokenProvider.getAccessToken();

  let response: Response;
  try {
    response = await fetchImpl(eventUrl(calendarId, eventId), {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleCalendarEventsError(
      classifyCalendarNetworkFailure().code,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 404) {
    return { eventId, status: 'cancelled' };
  }
  if (!response.ok) {
    const failure = classifyCalendarHttpStatus(
      response.status,
      readEventReason(payload),
    );
    throw new GoogleCalendarEventsError(failure.code);
  }

  return { eventId, status: 'cancelled' };
}

export function assertCalendarEventsScope(scope: string): void {
  const granted = scope.trim().split(/\s+/).filter(Boolean);
  if (granted.includes('https://www.googleapis.com/auth/calendar.events')) {
    throw new GoogleCalendarEventsError('calendar_events_scope_too_broad');
  }
  if (!granted.includes(GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE)) {
    throw new GoogleCalendarEventsError('calendar_events_scope_missing');
  }
}
