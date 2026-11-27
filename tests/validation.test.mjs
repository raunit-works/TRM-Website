import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEnquirySubmission,
  validateConsultationRequest,
  normalisePhoneNumber,
} from '../src/lib/validation.ts';
import { consultationConfig } from '../src/lib/consultation-config.ts';

const fixedNow = new Date('2026-11-25T00:00:00Z');

const validationContext = {
  config: {
    ...consultationConfig,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    appointmentStartLocal: '09:00',
    appointmentEndLocal: '22:00',
  },
};

function baseEnquiry(overrides = {}) {
  return {
    enquiryType: 'general',
    fullName: 'Dr Sarah Patel',
    professionalRole: 'General Medicine',
    email: 'sarah@clinic.com',
    phone: '+91 79858 20335',
    requirements: 'I need help improving my professional profile and content plan.',
    serviceIds: ['personal-branding-strategy', 'profile-management'],
    source: 'contact_page',
    privacyAcknowledged: true,
    ...overrides,
  };
}

function baseConsultation(overrides = {}) {
  return {
    ...baseEnquiry({ enquiryType: 'consultation' }),
    selectedSlotUtcISO: '2026-11-26T03:30:00Z',
    clientTimezone: 'Europe/Berlin',
    ...overrides,
  };
}

test('general enquiry validation accepts multi-service submissions', () => {
  const result = validateEnquirySubmission(baseEnquiry());
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.phone, '+917985820335');
    assert.equal(result.data.serviceIds.length, 2);
  }
});

test('duplicate service selections are rejected', () => {
  const result = validateEnquirySubmission(
    baseEnquiry({ serviceIds: ['profile-management', 'profile-management'] }),
  );
  assert.equal(result.success, false);
});

test('unknown service identifiers are rejected', () => {
  const result = validateEnquirySubmission(
    baseEnquiry({ serviceIds: ['not-a-service'] }),
  );
  assert.equal(result.success, false);
});

test('general enquiry validation requires sufficient contact information', () => {
  const result = validateEnquirySubmission(baseEnquiry({ email: 'not-an-email' }));
  assert.equal(result.success, false);
});

test('consultation validation requires a valid email address', () => {
  const result = validateConsultationRequest(
    baseConsultation({ email: 'sarah@' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, false);
});

test('consultation validation rejects unsafe social profile URLs', () => {
  const result = validateEnquirySubmission(
    baseEnquiry({ socialProfileUrl: 'javascript:alert(1)' }),
  );
  assert.equal(result.success, false);
});

test('privacy acknowledgement must be explicitly true', () => {
  const result = validateEnquirySubmission(
    baseEnquiry({ privacyAcknowledged: false }),
  );
  assert.equal(result.success, false);
});

test('public payloads cannot assign privileged fields', () => {
  const result = validateEnquirySubmission(
    baseEnquiry({
      status: 'confirmed',
      ownerIdentity: 'owner@example.com',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    }),
  );
  assert.equal(result.success, false);
});

test('valid consultation requests keep one authoritative UTC instant', () => {
  const result = validateConsultationRequest(
    baseConsultation(),
    fixedNow,
    validationContext,
  );

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.requestedStartUtcISO, '2026-11-26T03:30:00.000Z');
    assert.equal(result.data.requestedEndUtcISO, '2026-11-26T04:00:00.000Z');
    assert.equal(
      result.data.requestedOccupiedUntilUtcISO,
      '2026-11-26T04:05:00.000Z',
    );
    assert.equal(result.data.requestedOwnerLocalDate, '2026-11-26');
    assert.equal(result.data.requestedOwnerLocalTime, '09:00');
    assert.equal(result.data.requestedClientLocalDate, '2026-11-26');
    assert.equal(result.data.requestedClientLocalTime, '04:30');
    assert.equal(result.data.clientTimezone, 'Europe/Berlin');
  }
});

test('invalid client timezone identifiers are rejected server-side', () => {
  const result = validateConsultationRequest(
    baseConsultation({ clientTimezone: 'Mars/Phobos' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, false);
});

test('client timezone override is accepted when valid', () => {
  const result = validateConsultationRequest(
    baseConsultation({ clientTimezone: 'America/New_York' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.clientTimezone, 'America/New_York');
  }
});

test('consultation requests outside owner availability are rejected', () => {
  const result = validateConsultationRequest(
    baseConsultation({ selectedSlotUtcISO: '2026-11-26T17:30:00Z' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, false);
});

test('consultation requests inside the lead-time window are rejected', () => {
  const result = validateConsultationRequest(
    baseConsultation({ selectedSlotUtcISO: '2026-11-25T23:30:00Z' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, false);
});

test('consultation requests beyond the 30-day horizon are rejected', () => {
  const result = validateConsultationRequest(
    baseConsultation({ selectedSlotUtcISO: '2026-12-26T03:30:00Z' }),
    fixedNow,
    validationContext,
  );
  assert.equal(result.success, false);
});

test('disabled default booking rejects consultation requests', () => {
  const result = validateConsultationRequest(
    baseConsultation(),
    fixedNow,
    { config: consultationConfig },
  );
  assert.equal(result.success, false);
});

test('phone normalisation requires an explicit international code or selected country', () => {
  assert.equal(normalisePhoneNumber('7985820335'), null);
  assert.equal(normalisePhoneNumber('+91 79858 20335'), '+917985820335');
  assert.equal(normalisePhoneNumber('0091 79858 20335'), '+917985820335');
  assert.equal(normalisePhoneNumber('79858 20335', 'IN'), '+917985820335');
  assert.equal(normalisePhoneNumber('415 555 0132', '+1'), '+14155550132');
  assert.equal(normalisePhoneNumber('+1 415 555 0132'), '+14155550132');
  assert.equal(normalisePhoneNumber('123'), null);
});
