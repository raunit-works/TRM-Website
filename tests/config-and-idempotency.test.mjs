import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { consultationConfig } from '../src/lib/consultation-config.ts';
import {
  getEnvironmentStatus,
  isEnquirySubmissionEnabled,
  isConsultationBookingEnabled,
  isEnquirySubmissionAuthorized,
  isPublicBookingAuthorized,
  isOwnerScheduleConfigured,
} from '../src/lib/feature-flags.ts';
import {
  createSupabaseAnonClient,
  createSupabaseServiceClient,
} from '../src/server/supabase.ts';
import {
  canonicalJson,
  fingerprintPayload,
  createOperationId,
  createPublicReference,
  hashReviewToken,
} from '../src/server/idempotency.ts';
import {
  getEffectiveOccupiedRange,
  rangesOverlap,
  findConflicts,
  isReservationStatus,
} from '../src/lib/availability.ts';

test('approved booking defaults are non-sensitive and disabled', () => {
  assert.equal(consultationConfig.durationMinutes, 30);
  assert.equal(consultationConfig.bufferMinutes, 5);
  assert.equal(consultationConfig.slotIntervalMinutes, 30);
  assert.equal(consultationConfig.minLeadMinutes, 1440);
  assert.equal(consultationConfig.bookingHorizonDays, 30);
  assert.equal(consultationConfig.ownerTimezone, 'Asia/Kolkata');
  assert.equal(consultationConfig.clientTimezoneFallback, 'Asia/Kolkata');
  assert.equal(consultationConfig.meetingPlatform, 'google_meet');
  assert.equal(consultationConfig.bookingEnabled, false);
  assert.equal(consultationConfig.enquirySubmissionEnabled, false);
  assert.deepEqual(consultationConfig.workingDays, []);
  assert.equal(consultationConfig.appointmentStartLocal, null);
  assert.equal(consultationConfig.appointmentEndLocal, null);
  assert.equal(consultationConfig.suggestedWindow.active, false);
});

test('missing environment configuration disables both gates', () => {
  const status = getEnvironmentStatus({});
  assert.equal(status.enquirySubmissionEnabled, false);
  assert.equal(status.consultationBookingEnabled, false);
  assert.ok(status.missing.includes('NEXT_PUBLIC_SUPABASE_URL'));
  assert.ok(status.missing.includes('SUPABASE_SERVICE_ROLE_KEY'));
});

test('environment flags cannot override disabled application gates', () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    OWNER_EMAIL: 'talkreachmedia@gmail.com',
    ENQUIRY_SUBMISSION_ENABLED: 'true',
    CONSULTATION_BOOKING_ENABLED: 'true',
  };

  assert.equal(isEnquirySubmissionEnabled(env), false);
  assert.equal(isConsultationBookingEnabled(env), false);
});

test('Supabase clients fail clearly when required configuration is missing', () => {
  assert.throws(
    () => createSupabaseAnonClient({}),
    /NEXT_PUBLIC_SUPABASE_URL/,
  );
  assert.throws(
    () =>
      createSupabaseServiceClient({
        NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
      }),
    /SUPABASE_SERVICE_ROLE_KEY/,
  );
});

test('payload fingerprints are deterministic and key-order independent', () => {
  assert.equal(canonicalJson({ b: 2, a: 1 }), '{"a":1,"b":2}');
  assert.equal(
    fingerprintPayload({ b: 2, a: 1 }),
    fingerprintPayload({ a: 1, b: 2 }),
  );
});

test('operation ids and public references use safe formats', () => {
  assert.match(createOperationId('approval'), /^approval_[0-9a-f-]{36}$/);
  assert.match(createPublicReference('CON'), /^CON-[0-9A-F]{12}$/);
});

test('review token hashing produces a SHA-256 digest', () => {
  assert.equal(
    hashReviewToken('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
});

test('booking conflict checks include duration and buffer', () => {
  const start = new Date('2026-11-27T04:30:00Z');
  const requested = getEffectiveOccupiedRange(start, 30, 5);
  assert.equal(requested.end.toISOString(), '2026-11-27T05:05:00.000Z');

  const overlapping = {
    start: new Date('2026-11-27T05:00:00Z'),
    end: new Date('2026-11-27T05:30:00Z'),
  };
  const adjacent = {
    start: new Date('2026-11-27T05:05:00Z'),
    end: new Date('2026-11-27T05:35:00Z'),
  };

  assert.equal(rangesOverlap(requested, overlapping), true);
  assert.equal(findConflicts(requested, [overlapping]).length, 1);
  assert.equal(findConflicts(requested, [adjacent]).length, 0);
});

test('only approval processing and confirmed statuses reserve time', () => {
  assert.equal(isReservationStatus('approval_processing'), true);
  assert.equal(isReservationStatus('confirmed'), true);
  assert.equal(isReservationStatus('pending_approval'), false);
});

test('authorisation gates stay closed with valid hours but disabled gates', () => {
  const validHours = {
    ...consultationConfig,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    appointmentStartLocal: '09:00',
    appointmentEndLocal: '22:00',
  };
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    OWNER_EMAIL: 'talkreachmedia@gmail.com',
    ENQUIRY_SUBMISSION_ENABLED: 'true',
    CONSULTATION_BOOKING_ENABLED: 'true',
  };

  assert.equal(isOwnerScheduleConfigured(validHours), true);
  assert.equal(isOwnerScheduleConfigured(consultationConfig), false);
  assert.equal(
    isPublicBookingAuthorized(env, validHours, {
      validDatabaseConfig: true,
      futureIntegrationsConfigured: true,
    }),
    false,
  );
  assert.equal(
    isPublicBookingAuthorized({}, { ...validHours, bookingEnabled: true }, {
      validDatabaseConfig: true,
      futureIntegrationsConfigured: true,
    }),
    false,
  );
  assert.equal(
    isPublicBookingAuthorized(
      env,
      { ...validHours, bookingEnabled: true },
      { validDatabaseConfig: true, futureIntegrationsConfigured: false },
    ),
    false,
  );
  assert.equal(
    isEnquirySubmissionAuthorized(env, {
      validDatabaseConfig: true,
      controlledServerPathConfigured: false,
    }),
    false,
  );
});

test('source-level guards enforce schema, server boundary, MFA and efficient validation', () => {
  const foundation = readFileSync(
    new URL(
      '../supabase/migrations/202611250001_talkreach_foundation_schema.sql',
      import.meta.url,
    ),
    'utf8',
  );
  const policies = readFileSync(
    new URL(
      '../supabase/migrations/202611250002_talkreach_rls_policies.sql',
      import.meta.url,
    ),
    'utf8',
  );
  const supabaseSource = readFileSync(
    new URL('../src/server/supabase.ts', import.meta.url),
    'utf8',
  );
  const idempotencySource = readFileSync(
    new URL('../src/server/idempotency.ts', import.meta.url),
    'utf8',
  );
  const availabilitySource = readFileSync(
    new URL('../src/lib/availability.ts', import.meta.url),
    'utf8',
  );

  assert.match(foundation, /tstzrange\(occupied_from_utc, occupied_until_utc, '\[\)'\)/);
  assert.doesNotMatch(foundation, /tsrange\(occupied_from_utc/);
  assert.match(foundation, /reservation_release_requested/);
  assert.match(foundation, /consultation_requests_confirmed_integrity_check/);
  assert.match(foundation, /enforce_consultation_status_transition/);
  assert.match(policies, /auth\.jwt\(\)\s*->>\s*'aal'\),\s*''\)\s*=\s*'aal2'/);
  assert.match(supabaseSource, /import 'server-only'/);
  assert.match(supabaseSource, /TALKREACH_SCHEMA/);
  assert.match(idempotencySource, /import 'server-only'/);
  assert.doesNotMatch(
    availabilitySource,
    /generateOwnerAvailabilitySlots\(input\)\.find/,
  );
});
