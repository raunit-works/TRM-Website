import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

import {
  GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
  GOOGLE_OAUTH_SCOPES,
  normaliseGoogleScopes,
} from '../src/server/google/oauth-config.ts';
import {
  assertCalendarEventsScope,
  assertCalendarWindowClearBeforeCreation,
  assertGoogleEventId,
  buildCalendarEventBody,
  cancelGoogleCalendarEvent,
  createGoogleCalendarEvent,
  createGoogleCalendarEventWithRetry,
  getGoogleCalendarEvent,
  getGoogleCalendarEventState,
  reconcileGoogleMeetConference,
  updateGoogleCalendarEvent,
} from '../src/server/google/calendar-events.ts';
import {
  assertConfirmationReady,
  buildConfirmationCommand,
  newConfirmationIds,
  prepareConfirmation,
} from '../src/server/consultation-confirmation.ts';
import { runConsultationConfirmation } from '../src/server/consultation-confirmation-orchestrator.ts';

const projectRoot = process.cwd();
const ownerId = '2719ee5f-9031-4deb-8430-55421f4a83f5';
const consultationId = '11111111-1111-5111-8111-111111111111';
const enquiryId = '22222222-2222-5222-8222-222222222222';
const providerEventId = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const startIso = '2026-12-10T10:00:00.000Z';
const endIso = '2026-12-10T10:30:00.000Z';
const occupiedIso = '2026-12-10T10:40:00.000Z';
const meetUrl = 'https://meet.google.com/abc-defg-hij';
const consultationReference = 'CON-ABCDEF123456';
const enquiryReference = 'ENQ-ABCDEF123456';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function baseEnv() {
  return {
    GOOGLE_INTEGRATION_READY: 'true',
    GOOGLE_CALENDAR_ID: 'primary',
  };
}

function tokenProvider() {
  return {
    async getAccessToken() {
      return 'mock-access-token';
    },
  };
}

function consultation(overrides = {}) {
  return {
    id: consultationId,
    public_reference: consultationReference,
    enquiry_id: enquiryId,
    requested_start_utc: startIso,
    requested_end_utc: endIso,
    requested_occupied_until_utc: occupiedIso,
    proposed_start_utc: null,
    proposed_end_utc: null,
    proposed_occupied_until_utc: null,
    business_status: 'approval_processing',
    calendar_status: 'pending',
    meet_status: 'not_generated',
    google_calendar_event_id: null,
    google_meet_url: null,
    confirmed_start_utc: null,
    confirmed_end_utc: null,
    approved_at: '2026-12-01T09:00:00.000Z',
    approved_by: ownerId,
    duration_minutes: 30,
    buffer_minutes: 10,
    owner_timezone: 'Asia/Kolkata',
    client_timezone: 'Europe/London',
    availability_verification: {
      status: 'clear',
      checked_at: '2026-12-01T09:00:00.000Z',
      selected_start_utc: startIso,
      operation: 'approve',
      source: 'owner_workspace_server',
      actor_owner_id: ownerId,
    },
    version: 1,
    ...overrides,
  };
}

function enquiry() {
  return {
    id: enquiryId,
    public_reference: enquiryReference,
    email: 'client@example.com',
    full_name: 'Example Client',
  };
}

function eventPayload(
  overrides = {},
  eventId = providerEventId,
  clientEventId = consultationId,
) {
  return {
    id: eventId,
    status: 'confirmed',
    start: { dateTime: startIso, timeZone: 'Asia/Kolkata' },
    end: { dateTime: endIso, timeZone: 'Asia/Kolkata' },
    hangoutLink: meetUrl,
    htmlLink: 'https://calendar.google.com/event?eid=mock',
    conferenceData: {
      createRequest: {
        requestId: eventId,
        status: { statusCode: 'success' },
      },
      entryPoints: [
        { entryPointType: 'video', uri: meetUrl },
        { entryPointType: 'phone', uri: 'tel:+440000000000' },
      ],
    },
    extendedProperties: {
      private: {
        talkreach_app: 'consultation',
        consultation_reference: consultationReference,
        enquiry_reference: enquiryReference,
        client_event_id: clientEventId,
      },
    },
    ...overrides,
  };
}

function pendingPayload() {
  return eventPayload({
    hangoutLink: undefined,
    htmlLink: null,
    conferenceData: {
      createRequest: {
        requestId: providerEventId,
        status: { statusCode: 'pending' },
      },
    },
  });
}

function failurePayload() {
  return eventPayload({
    hangoutLink: undefined,
    htmlLink: null,
    conferenceData: {
      createRequest: {
        requestId: providerEventId,
        status: { statusCode: 'failure' },
      },
    },
  });
}

function freeBusyResponse(busy = []) {
  return jsonResponse({ calendars: { primary: { busy } } });
}

function isFreeBusyRequest(url) {
  return String(url).includes('/calendar/v3/freeBusy');
}

function expectedMetadata() {
  return {
    consultationReference,
    enquiryReference,
    clientEventId: consultationId,
  };
}

function baseCreateInput(overrides = {}) {
  return {
    env: baseEnv(),
    eventId: providerEventId,
    clientEventId: consultationId,
    consultationReference,
    enquiryReference,
    clientEmail: 'client@example.com',
    clientName: 'Example Client',
    serviceLabels: [],
    start: new Date(startIso),
    end: new Date(endIso),
    occupiedUntil: new Date(occupiedIso),
    ownerTimezone: 'Asia/Kolkata',
    clientTimezone: 'Europe/London',
    tokenProvider: tokenProvider(),
    jitterImpl: () => 0,
    ...overrides,
  };
}

test('OAuth scopes include only the owned Calendar events write scope', () => {
  assert.deepEqual([...GOOGLE_OAUTH_SCOPES], [
    'openid',
    'email',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/calendar.freebusy',
    GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
  ]);
  assert.deepEqual(
    normaliseGoogleScopes(['calendar.events.owned', ...GOOGLE_OAUTH_SCOPES.slice(0, 4)].join(' ')).sort(),
    [...GOOGLE_OAUTH_SCOPES].sort(),
  );
  assert.doesNotThrow(() => assertCalendarEventsScope(GOOGLE_OAUTH_SCOPES.join(' ')));
  assert.throws(
    () => assertCalendarEventsScope('https://www.googleapis.com/auth/calendar.events'),
    /calendar_events_scope_too_broad/,
  );
});

test('provider event IDs are deterministic base32hex-compatible values and reject UUIDs', () => {
  assert.doesNotThrow(() => assertGoogleEventId(providerEventId));
  assert.throws(() => assertGoogleEventId(consultationId), /calendar_invalid_event_id/);

  const input = {
    consultation: consultation(),
    enquiry: enquiry(),
    serviceLabels: ['Strategy'],
    actorOwnerId: ownerId,
    env: baseEnv(),
  };
  const first = prepareConfirmation(input);
  const second = prepareConfirmation(input);
  assert.match(first.clientEventId, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(first.providerEventId, /^[0-9a-v]{5,1024}$/);
  assert.equal(first.providerEventId.includes('-'), false);
  assert.equal(first.providerEventId, second.providerEventId);
  assert.equal(first.calendarEvent.eventId, first.providerEventId);
  assert.equal(first.calendarOperation.clientEventId, first.clientEventId);
  assert.equal(first.calendarOperation.providerEventId, first.providerEventId);
  assert.notEqual(
    first.providerEventId,
    prepareConfirmation({ ...input, consultation: consultation({ version: 2 }) }).providerEventId,
  );
});

test('Calendar insertion uses the documented event resource and no eventId query parameter', async () => {
  await assert.rejects(
    createGoogleCalendarEvent(baseCreateInput({ env: { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'false' } })),
    /google_integration_not_ready/,
  );

  const body = buildCalendarEventBody(baseCreateInput());
  assert.equal(body.id, providerEventId);
  assert.equal(body.conferenceData?.createRequest?.requestId, providerEventId);
  assert.equal(body.conferenceData?.createRequest?.status?.statusCode, 'success');
  assert.equal(body.extendedProperties?.private?.talkreach_app, 'consultation');
  assert.equal(body.extendedProperties?.private?.client_event_id, consultationId);
  assert.equal(JSON.stringify(body).includes('requirements'), false);

  const requests = [];
  const result = await createGoogleCalendarEvent(
    baseCreateInput({
      fetchImpl: async (url, init) => {
        requests.push({ url: String(url), init });
        return jsonResponse(eventPayload(), 201);
      },
    }),
  );
  assert.equal(requests.length, 1);
  const requestUrl = new URL(requests[0].url);
  assert.equal(requestUrl.pathname, '/calendar/v3/calendars/primary/events');
  assert.equal(requestUrl.searchParams.get('eventId'), null);
  assert.equal(requestUrl.searchParams.get('conferenceDataVersion'), '1');
  assert.equal(requestUrl.searchParams.get('sendUpdates'), 'none');
  assert.equal(requests[0].init.method, 'POST');
  const serialised = JSON.parse(requests[0].init.body);
  assert.equal(serialised.id, providerEventId);
  assert.equal(serialised.extendedProperties.private.client_event_id, consultationId);
  assert.deepEqual(result, {
    providerEventId,
    meetUrl,
    htmlLink: 'https://calendar.google.com/event?eid=mock',
  });
});

test('duplicate responses and lookups use the provider event path with ownership checks', async () => {
  const requests = [];
  const result = await createGoogleCalendarEvent(
    baseCreateInput({
      fetchImpl: async (url, init) => {
        requests.push({ url: String(url), method: init.method });
        if (init.method === 'POST') return jsonResponse({ error: 'duplicate' }, 409);
        return jsonResponse(eventPayload());
      },
    }),
  );
  assert.deepEqual(requests.map((request) => request.method), ['POST', 'GET']);
  assert.equal(new URL(requests[1].url).pathname, `/calendar/v3/calendars/primary/events/${providerEventId}`);
  assert.equal(new URL(requests[1].url).searchParams.get('eventId'), null);
  assert.equal(result.meetUrl, meetUrl);

  const missing = await getGoogleCalendarEvent({
    env: baseEnv(),
    eventId: providerEventId,
    expectedMetadata: expectedMetadata(),
    tokenProvider: tokenProvider(),
    fetchImpl: async () => jsonResponse({ error: 'not_found' }, 404),
  });
  assert.equal(missing, null);

  await assert.rejects(
    getGoogleCalendarEvent({
      env: baseEnv(),
      eventId: providerEventId,
      expectedMetadata: { ...expectedMetadata(), clientEventId: '33333333-3333-5333-8333-333333333333' },
      tokenProvider: tokenProvider(),
      fetchImpl: async () => jsonResponse(eventPayload()),
    }),
    /calendar_event_ownership_mismatch/,
  );
});

test('Calendar failures are classified without leaking provider details', async () => {
  await assert.rejects(
    createGoogleCalendarEvent(
      baseCreateInput({
        fetchImpl: async () => jsonResponse({ error: { errors: [{ reason: 'forbidden' }] } }, 403),
      }),
    ),
    /calendar_permission_denied/,
  );
  await assert.rejects(
    createGoogleCalendarEvent(
      baseCreateInput({
        fetchImpl: async () => jsonResponse({ error: { errors: [{ reason: 'backendError' }] } }, 503),
      }),
    ),
    /calendar_backend_error/,
  );
});

test('immediate availability recheck covers the five-minute buffered interval', async () => {
  await assert.rejects(
    assertCalendarWindowClearBeforeCreation({
      env: { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'false' },
      start: new Date(startIso),
      end: new Date(endIso),
      occupiedUntil: new Date(occupiedIso),
      fetchImpl: async () => {
        throw new Error('unexpected_live_request');
      },
    }),
    /google_integration_not_ready/,
  );

  const requests = [];
  await assertCalendarWindowClearBeforeCreation({
    env: baseEnv(),
    start: new Date(startIso),
    end: new Date(endIso),
    occupiedUntil: new Date(occupiedIso),
    tokenProvider: tokenProvider(),
    fetchImpl: async (url, init) => {
      requests.push({ url: String(url), body: JSON.parse(init.body) });
      return freeBusyResponse();
    },
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].body.timeMax, occupiedIso);

  await assert.rejects(
    assertCalendarWindowClearBeforeCreation({
      env: baseEnv(),
      start: new Date(startIso),
      end: new Date(endIso),
      occupiedUntil: new Date(occupiedIso),
      tokenProvider: tokenProvider(),
      fetchImpl: async () =>
        freeBusyResponse([
          { start: '2026-12-10T10:35:00.000Z', end: '2026-12-10T10:38:00.000Z' },
        ]),
    }),
    /calendar_slot_conflict/,
  );
});

test('bounded retries reconcile ambiguous outcomes without duplicate creation', async () => {
  const requests = [];
  const sleeps = [];
  const result = await createGoogleCalendarEventWithRetry(
    baseCreateInput({
      maxAttempts: 3,
      sleepImpl: async (milliseconds) => {
        sleeps.push(milliseconds);
      },
      fetchImpl: async (url, init) => {
        requests.push({ url: String(url), method: init.method });
        if (isFreeBusyRequest(url)) return freeBusyResponse();
        const eventPosts = requests.filter(
          (request) => request.method === 'POST' && !isFreeBusyRequest(request.url),
        );
        if (init.method === 'POST' && eventPosts.length === 1) {
          return jsonResponse({ error: { errors: [{ reason: 'backendError' }] } }, 503);
        }
        return jsonResponse(eventPayload(), 201);
      },
    }),
  );
  assert.equal(result.meetUrl, meetUrl);
  assert.equal(
    requests.filter((request) => request.method === 'POST' && !isFreeBusyRequest(request.url)).length,
    1,
  );
  assert.equal(requests.filter((request) => isFreeBusyRequest(request.url)).length, 1);
  assert.deepEqual(sleeps, [500]);

  const ambiguousRequests = [];
  let ambiguousReads = 0;
  const ambiguous = await createGoogleCalendarEventWithRetry(
    baseCreateInput({
      fetchImpl: async (url, init) => {
        ambiguousRequests.push({ url: String(url), method: init.method });
        if (isFreeBusyRequest(url)) return freeBusyResponse();
        if (init.method === 'POST') throw new Error('simulated_network_failure');
        ambiguousReads += 1;
        return jsonResponse(ambiguousReads === 1 ? pendingPayload() : eventPayload());
      },
      maxAttempts: 2,
      sleepImpl: async () => {},
    }),
  );
  assert.equal(ambiguous.meetUrl, meetUrl);
  assert.equal(
    ambiguousRequests.filter((request) => request.method === 'POST' && !isFreeBusyRequest(request.url)).length,
    1,
  );

  await assert.rejects(
    createGoogleCalendarEventWithRetry(
      baseCreateInput({
        fetchImpl: async (url, init) => {
          if (isFreeBusyRequest(url)) return freeBusyResponse();
          if (init.method === 'POST') throw new Error('simulated_network_failure');
          return jsonResponse({ error: { errors: [{ reason: 'backendError' }] } }, 503);
        },
        maxAttempts: 2,
        sleepImpl: async () => {},
      }),
    ),
    /calendar_backend_error/,
  );
});

test('realistic pending, failure and cancelled Google responses fail closed', async () => {
  const state = await getGoogleCalendarEventState({
    env: baseEnv(),
    eventId: providerEventId,
    expectedMetadata: expectedMetadata(),
    tokenProvider: tokenProvider(),
    fetchImpl: async () => jsonResponse(pendingPayload()),
  });
  assert.equal(state?.meetUrl, null);
  assert.equal(state?.conferenceStatus, 'pending');

  const sleeps = [];
  const reconciled = await reconcileGoogleMeetConference({
    env: baseEnv(),
    eventId: providerEventId,
    expectedMetadata: expectedMetadata(),
    tokenProvider: tokenProvider(),
    maxAttempts: 3,
    sleepImpl: async (milliseconds) => {
      sleeps.push(milliseconds);
    },
    jitterImpl: () => 0,
    fetchImpl: (() => {
      let reads = 0;
      return async () => {
        reads += 1;
        return jsonResponse(reads === 1 ? pendingPayload() : eventPayload());
      };
    })(),
  });
  assert.equal(reconciled.meetUrl, meetUrl);
  assert.deepEqual(sleeps, [500]);

  await assert.rejects(
    getGoogleCalendarEvent({
      env: baseEnv(),
      eventId: providerEventId,
      expectedMetadata: expectedMetadata(),
      tokenProvider: tokenProvider(),
      fetchImpl: async () => jsonResponse(failurePayload()),
    }),
    /calendar_conference_failed/,
  );
  await assert.rejects(
    getGoogleCalendarEventState({
      env: baseEnv(),
      eventId: providerEventId,
      expectedMetadata: expectedMetadata(),
      tokenProvider: tokenProvider(),
      fetchImpl: async () => jsonResponse(eventPayload({ status: 'cancelled' })),
    }),
    /calendar_event_cancelled/,
  );
  await assert.rejects(
    reconcileGoogleMeetConference({
      env: baseEnv(),
      eventId: providerEventId,
      expectedMetadata: expectedMetadata(),
      tokenProvider: tokenProvider(),
      maxAttempts: 2,
      sleepImpl: async () => {},
      fetchImpl: async () => jsonResponse(pendingPayload()),
    }),
    /calendar_meet_link_pending/,
  );
});

test('Calendar updates and cancellations use provider paths and remain server-gated', async () => {
  await assert.rejects(
    updateGoogleCalendarEvent({
      env: { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'false' },
      eventId: providerEventId,
      start: new Date(startIso),
      end: new Date(endIso),
      fetchImpl: async () => {
        throw new Error('unexpected_live_request');
      },
    }),
    /google_integration_not_ready/,
  );

  const updateRequests = [];
  const updated = await updateGoogleCalendarEvent({
    env: baseEnv(),
    eventId: providerEventId,
    expectedMetadata: expectedMetadata(),
    start: new Date(startIso),
    end: new Date(endIso),
    tokenProvider: tokenProvider(),
    fetchImpl: async (url, init) => {
      updateRequests.push({ url: String(url), init });
      return jsonResponse(eventPayload(), 200);
    },
  });
  assert.equal(updateRequests.length, 1);
  assert.equal(updateRequests[0].init.method, 'PATCH');
  assert.equal(new URL(updateRequests[0].url).pathname, `/calendar/v3/calendars/primary/events/${providerEventId}`);
  assert.equal(JSON.parse(updateRequests[0].init.body).start.dateTime, startIso);
  assert.equal(updated.meetUrl, meetUrl);

  const deleteRequests = [];
  const cancelled = await cancelGoogleCalendarEvent({
    env: baseEnv(),
    eventId: providerEventId,
    tokenProvider: tokenProvider(),
    fetchImpl: async (url, init) => {
      deleteRequests.push({ url: String(url), method: init.method });
      return jsonResponse({ error: 'not_found' }, 404);
    },
  });
  assert.deepEqual(cancelled, { eventId: providerEventId, status: 'cancelled' });
  assert.equal(new URL(deleteRequests[0].url).pathname, `/calendar/v3/calendars/primary/events/${providerEventId}`);
});

test('confirmation preparation is deterministic, gated and race-safe', () => {
  const input = {
    consultation: consultation(),
    enquiry: enquiry(),
    serviceLabels: ['Strategy'],
    actorOwnerId: ownerId,
    env: baseEnv(),
  };
  const first = prepareConfirmation(input);
  assert.equal(first.selectedStartUtc, startIso);
  assert.equal(first.selectedEndUtc, endIso);
  assert.equal(first.selectedOccupiedUntilUtc, occupiedIso);
  assert.equal(first.expectedVersion, 1);
  assert.equal(first.calendarOperation.idempotencyKey, `calendar_create_${first.providerEventId}`);
  assert.equal(first.calendarEvent.clientEmail, 'client@example.com');

  assert.throws(
    () => assertConfirmationReady(consultation({ confirmed_start_utc: startIso }), ownerId),
    /confirmation_already_recorded/,
  );
  assert.throws(
    () => assertConfirmationReady(consultation(), '33333333-3333-4333-8333-333333333333'),
    /confirmation_owner_approval_invalid/,
  );
  assert.throws(
    () =>
      assertConfirmationReady(
        consultation({
          availability_verification: {
            ...consultation().availability_verification,
            selected_start_utc: '2026-12-10T11:00:00.000Z',
          },
        }),
        ownerId,
      ),
    /confirmation_availability_slot_mismatch/,
  );
});

test('confirmation command binds internal operation, provider ID, version and one notification', () => {
  const preparation = prepareConfirmation({
    consultation: consultation(),
    enquiry: enquiry(),
    serviceLabels: [],
    actorOwnerId: ownerId,
    env: baseEnv(),
  });
  const ids = {
    idempotencyKey: '44444444-4444-4444-8444-444444444444',
    correlationId: '55555555-5555-4555-8555-555555555555',
  };
  const command = buildConfirmationCommand({
    consultation: consultation(),
    enquiry: enquiry(),
    actorOwnerId: ownerId,
    preparation,
    result: {
      clientEventId: preparation.clientEventId,
      providerEventId: preparation.providerEventId,
      meetUrl,
      conferenceStatus: 'success',
    },
    ids,
  });

  assert.equal(command.rpc.name, 'owner_confirm_consultation');
  assert.equal(command.rpc.params.p_public_reference, consultationReference);
  assert.equal(command.rpc.params.p_client_event_id, preparation.clientEventId);
  assert.equal(command.rpc.params.p_provider_event_id, preparation.providerEventId);
  assert.equal(command.rpc.params.p_expected_version, 1);
  assert.equal(command.rpc.params.p_idempotency_key, ids.idempotencyKey);
  assert.equal(command.notificationJob.eventKind, 'client_confirmed_consultation');
  assert.equal(command.notificationJob.templateKey, 'client-confirmed-consultation');
  assert.equal(
    command.notificationJob.idempotencyKey,
    'notification_client_confirmed_enq-abcdef123456',
  );

  const generated = newConfirmationIds();
  assert.match(generated.idempotencyKey, /^[0-9a-f-]{36}$/);
  assert.match(generated.correlationId, /^[0-9a-f-]{36}$/);

  assert.throws(
    () =>
      buildConfirmationCommand({
        consultation: consultation(),
        enquiry: enquiry(),
        actorOwnerId: ownerId,
        preparation,
        result: {
          clientEventId: preparation.clientEventId,
          providerEventId: preparation.providerEventId,
          meetUrl: 'https://calendar.google.com/event?eid=mock',
          conferenceStatus: 'success',
        },
        ids,
      }),
    /confirmation_meet_url_invalid|confirmation_state_transition_invalid/,
  );
  assert.throws(
    () =>
      buildConfirmationCommand({
        consultation: consultation(),
        enquiry: enquiry(),
        actorOwnerId: ownerId,
        preparation,
        result: {
          clientEventId: preparation.clientEventId,
          providerEventId: consultationId,
          meetUrl,
          conferenceStatus: 'success',
        },
        ids,
      }),
    /confirmation_provider_event_id_invalid/,
  );
});

test('confirmation orchestrator coordinates gates, verification, operation state and confirmation', async () => {
  const calls = [];
  const preparationInput = {
    consultation: consultation(),
    enquiry: enquiry(),
    serviceLabels: [],
    actorOwnerId: ownerId,
    env: baseEnv(),
  };
  const preparation = prepareConfirmation(preparationInput);
  const dependencies = {
    assertGatesEnabled: async () => {
      calls.push('gates');
    },
    verifyApprovalAndReservation: async () => {
      calls.push('verify');
    },
    loadCalendarOperation: async () => {
      calls.push('load');
      return null;
    },
    markOperationState: async (input) => {
      calls.push(`state:${input.status}`);
    },
    confirm: async (command) => {
      calls.push('confirm');
      assert.equal(command.rpc.params.p_expected_version, 1);
      return { status: 'confirmed' };
    },
  };

  const result = await runConsultationConfirmation(
    {
      consultation: consultation(),
      enquiry: enquiry(),
      serviceLabels: [],
      actorOwnerId: ownerId,
      env: baseEnv(),
      tokenProvider: tokenProvider(),
      fetchImpl: async (url, init) => {
        if (isFreeBusyRequest(url)) return freeBusyResponse();
        assert.equal(init.method, 'POST');
        return jsonResponse(
          eventPayload({}, preparation.providerEventId, preparation.clientEventId),
          201,
        );
      },
    },
    dependencies,
  );
  assert.equal(result.status, 'confirmed');
  assert.equal(result.provider.providerEventId, preparation.providerEventId);
  assert.deepEqual(calls, ['gates', 'load', 'state:processing', 'verify', 'confirm']);

  await assert.rejects(
    runConsultationConfirmation(
      {
        consultation: consultation(),
        enquiry: enquiry(),
        serviceLabels: [],
        actorOwnerId: ownerId,
        env: baseEnv(),
        fetchImpl: async () => {
          throw new Error('unexpected_live_request');
        },
      },
      {
        ...dependencies,
        assertGatesEnabled: async () => {
          throw new Error('integration_gate_closed');
        },
      },
    ),
    /integration_gate_closed/,
  );
});

test('Phase 6 SQL validates provider IDs, operation version, reservation and one notification', async () => {
  const migration = await readFile(
    path.join(
      projectRoot,
      'supabase/migrations/202611300003_talkreach_phase6_consultation_confirmation.sql',
    ),
    'utf8',
  );

  assert.match(migration, /create or replace function talkreach\.owner_confirm_consultation/);
  assert.match(migration, /if v_role <> 'service_role' then/);
  assert.match(migration, /p_provider_event_id !~ '\^\[0-9a-v\]\+\$'/);
  assert.doesNotMatch(migration, /coalesce\(p_provider_event_id, ''\) <> p_client_event_id::text/);
  assert.match(migration, /v_consultation\.version <> p_expected_version/);
  assert.match(migration, /consultation_reservations/);
  assert.match(migration, /where id = p_actor_owner_id and active is true/);
  assert.doesNotMatch(migration, /is_active is true/);
  assert.match(migration, /coalesce\(v_operation\.provider_event_id, ''\) <> p_provider_event_id/);
  assert.match(migration, /grant execute on function talkreach\.owner_confirm_consultation\(text, uuid, text, text, timestamptz, timestamptz, uuid, integer, uuid, uuid\) to service_role;/);
  assert.match(migration, /to service_role;/);
  assert.doesNotMatch(migration, /grant execute on function talkreach\.owner_confirm_consultation[\s\S]*to authenticated;/);
  assert.match(migration, /business_status = 'confirmed'/);
  assert.match(migration, /calendar_status = 'synced'/);
  assert.match(migration, /meet_status = 'generated'/);
  assert.match(migration, /notification_client_confirmed_/);
  assert.match(migration, /on conflict \(idempotency_key\) do nothing/);
  assert.match(migration, /owner_mark_calendar_operation_state/);
  assert.match(migration, /'ambiguous'/);
});

test('owner workspace exposes truthful external registration state', async () => {
  const workspace = await readFile(
    path.join(projectRoot, 'src/server/owner/workspace.ts'),
    'utf8',
  );
  const detailPage = await readFile(
    path.join(
      projectRoot,
      'src/app/owner/consultations/[reference]/page.tsx',
    ),
    'utf8',
  );

  assert.match(workspace, /calendar_operations/);
  assert.match(workspace, /calendarOperationStatus/);
  assert.match(workspace, /confirmedStartUtc/);
  assert.match(workspace, /approvedAt/);
  assert.match(detailPage, /Final\s+confirmation requires a separately authorised external registration step/);
});
