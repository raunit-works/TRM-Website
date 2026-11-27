import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { Buffer } from 'node:buffer';
import {
  buildMimeMessage,
  escapeHtml,
  isSafeEmail,
} from '../src/lib/email-security.ts';
import {
  getZonedOffsetLabel,
  formatMeetingWindow,
  formatZonedDateTime,
} from '../src/lib/email-format.ts';
import {
  renderClientConsultationAcknowledgementEmail,
  renderClientGeneralAcknowledgementEmail,
  renderFutureConfirmedConsultationEmail,
  renderFutureConsultationLifecycleEmail,
  renderOwnerConsultationRequestEmail,
  renderOwnerGeneralEnquiryEmail,
  assertConfirmedConsultationPrerequisites,
} from '../src/lib/email-templates.ts';
import {
  getNotificationGmailReadiness,
  isNotificationDispatchAuthorized,
} from '../src/lib/notification-gates.ts';
import {
  buildSubmissionNotificationJobs,
  assertUniqueNotificationJobs,
} from '../src/lib/notification-outbox.ts';
import {
  classifyGmailNetworkFailure,
  classifyGmailHttpStatus,
  nextRetryDelaySeconds,
  shouldRetryGmailFailure,
} from '../src/lib/gmail-error-policy.ts';
import {
  assertNotificationDispatchAllowed,
  buildNotificationCompletionCommand,
  mapGmailResultToDeliveryState,
} from '../src/lib/notification-dispatch.ts';
import { NOTIFICATION_OPERATION_TYPES } from '../src/lib/notification-events.ts';
import { createGmailHttpTransport } from '../src/server/notifications/gmail-transport.ts';

const projectRoot = process.cwd();

const generalEnquiry = {
  id: '11111111-1111-4111-8111-111111111111',
  publicReference: 'ENQ-0123456789AB',
  enquiryType: 'general',
  fullName: 'Asha Verma <script>alert(1)</script>',
  professionalRole: 'Dermatologist',
  email: 'asha@example.com',
  phoneE164: '+919876543210',
  clinicName: 'Sunshine Skin Clinic',
  city: 'Lucknow',
  socialProfileUrl: 'https://instagram.com/example.clinic',
  requirements: 'Need <b>branding</b> and social media support.',
  serviceLabels: ['Social Media Management', 'Website Development'],
  createdAtIso: '2026-01-10T08:00:00.000Z',
  status: 'received',
  source: 'contact_page',
  idempotencyKey: 'enq_22222222-2222-4222-8222-222222222222',
};

const consultationEnquiry = {
  ...generalEnquiry,
  enquiryType: 'consultation',
};

const winterConsultation = {
  id: '33333333-3333-4333-8333-333333333333',
  publicReference: 'ENQ-0123456789AB',
  consultationReference: 'CON-0123456789AB',
  requestedStartUtcISO: '2026-01-14T17:00:00.000Z',
  requestedEndUtcISO: '2026-01-14T17:30:00.000Z',
  clientTimezone: 'America/New_York',
  ownerTimezone: 'Asia/Kolkata',
  durationMinutes: 30,
  bufferMinutes: 5,
  businessStatus: 'pending_approval',
  meetingPlatform: 'google_meet',
  detectedClientTimezone: 'America/New_York',
};

const summerConsultation = {
  ...winterConsultation,
  requestedStartUtcISO: '2026-07-14T16:00:00.000Z',
  requestedEndUtcISO: '2026-07-14T16:30:00.000Z',
  clientTimezone: 'Europe/Berlin',
  detectedClientTimezone: 'Europe/Berlin',
};

test('mock owner general enquiry notification includes persisted details and escapes client HTML', () => {
  const email = renderOwnerGeneralEnquiryEmail(generalEnquiry);

  assert.match(email.subject, /New general enquiry ENQ-0123456789AB/);
  assert.match(email.html, /Professional role \/ specialty/);
  assert.match(email.html, /\+919876543210/);
  assert.match(email.html, /Social Media Management, Website Development/);
  assert.match(email.html, /2026-01-10 08:00:00 UTC/);
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(email.html, /&lt;b&gt;branding&lt;\/b&gt;/);
  assert.ok(!email.html.includes('<script>alert(1)</script>'));
});

test('mock owner consultation notification keeps pending status and avoids fabricated meeting data', () => {
  const email = renderOwnerConsultationRequestEmail(
    consultationEnquiry,
    winterConsultation,
  );

  assert.match(email.subject, /awaiting review/);
  assert.match(email.html, /pending approval/i);
  assert.match(email.html, /12:00–12:30 America\/New_York \(GMT-5\)/);
  assert.match(email.html, /22:30–23:00 Asia\/Kolkata \(GMT\+5:30\)/);
  assert.match(email.html, /Google Meet \(link not generated\)/);
  assert.match(email.html, /not confirmed/i);
  assert.match(email.html, /\/owner\/consultations\/CON-0123456789AB/);
  assert.ok(!email.html.includes('meet.google.com/'));
  assert.ok(!email.html.includes('calendarEventId'));
});

test('mock client general acknowledgement is personalised and does not promise a response time', () => {
  const email = renderClientGeneralAcknowledgementEmail(generalEnquiry);

  assert.match(email.subject, /Enquiry received ENQ-0123456789AB/);
  assert.match(email.text, /Hello Asha/);
  assert.match(email.text, /ENQ-0123456789AB/);
  assert.match(email.text, /Social Media Management, Website Development/);
  assert.ok(!/within \d+ (hour|day)/i.test(email.text));
  assert.ok(!/confirmed/i.test(email.text));
});

test('mock client consultation acknowledgement states pending approval and not booked', () => {
  const email = renderClientConsultationAcknowledgementEmail(
    consultationEnquiry,
    winterConsultation,
  );

  assert.match(email.subject, /awaiting confirmation/);
  assert.match(email.text, /awaiting owner confirmation/);
  assert.match(email.text, /not booked/i);
  assert.match(email.text, /12:00–12:30 America\/New_York \(GMT-5\)/);
  assert.match(email.text, /Google Meet link/);
});

test('confirmed consultation template requires all approval, calendar and Meet prerequisites', () => {
  const base = {
    enquiry: { ...consultationEnquiry, status: 'confirmed' },
    consultation: { ...winterConsultation, businessStatus: 'confirmed' },
    confirmedStartUtcISO: '2026-01-14T17:00:00.000Z',
    confirmedEndUtcISO: '2026-01-14T17:30:00.000Z',
    approvedAt: '2026-01-13T10:00:00.000Z',
    approvedByOwnerId: '44444444-4444-4444-8444-444444444444',
    googleCalendarEventId: 'calendar-event-123',
    googleMeetUrl: 'https://meet.google.com/abc-defg-hij',
    calendarStatus: 'synced',
    meetStatus: 'generated',
  };

  assert.doesNotThrow(() => assertConfirmedConsultationPrerequisites(base));

  assert.throws(
    () =>
      assertConfirmedConsultationPrerequisites({
        ...base,
        googleMeetUrl: '',
      }),
    /confirmation_prerequisites_missing/,
  );

  assert.throws(
    () =>
      assertConfirmedConsultationPrerequisites({
        ...base,
        calendarStatus: 'pending',
      }),
    /confirmation_prerequisites_missing/,
  );
});

test('mock confirmed consultation email includes validated meeting details', () => {
  const email = renderFutureConfirmedConsultationEmail({
    enquiry: { ...consultationEnquiry, status: 'confirmed' },
    consultation: { ...winterConsultation, businessStatus: 'confirmed' },
    confirmedStartUtcISO: '2026-01-14T17:00:00.000Z',
    confirmedEndUtcISO: '2026-01-14T17:30:00.000Z',
    approvedAt: '2026-01-13T10:00:00.000Z',
    approvedByOwnerId: '44444444-4444-4444-8444-444444444444',
    googleCalendarEventId: 'calendar-event-123',
    googleMeetUrl: 'https://meet.google.com/abc-defg-hij',
    calendarStatus: 'synced',
    meetStatus: 'generated',
  });

  assert.match(email.subject, /Consultation confirmed/);
  assert.match(email.text, /12:00–12:30 America\/New_York \(GMT-5\)/);
  assert.match(email.text, /30 minutes/);
  assert.match(email.text, /https:\/\/meet\.google\.com\/abc-defg-hij/);
  assert.match(email.text, /ENQ-0123456789AB/);
});

test('mock future lifecycle templates avoid invented policies and require proposed times for rescheduling', () => {
  const declined = renderFutureConsultationLifecycleEmail({
    kind: 'declined',
    enquiry: consultationEnquiry,
    consultation: winterConsultation,
    note: 'Owner unavailable.',
  });
  const reschedule = renderFutureConsultationLifecycleEmail({
    kind: 'reschedule_proposed',
    enquiry: consultationEnquiry,
    consultation: winterConsultation,
    proposedStartUtcISO: '2026-01-15T17:00:00.000Z',
    proposedEndUtcISO: '2026-01-15T17:30:00.000Z',
  });

  assert.match(declined.text, /not approved/i);
  assert.match(reschedule.text, /14 Jan 2026, 12:00–12:30 America\/New_York \(GMT-5\)/);
  assert.match(reschedule.text, /15 Jan 2026, 12:00–12:30 America\/New_York \(GMT-5\)/);
  assert.match(declined.text, /No payment, refund or cancellation penalty is stated/i);

  assert.throws(
    () =>
      renderFutureConsultationLifecycleEmail({
        kind: 'reschedule_proposed',
        enquiry: consultationEnquiry,
        consultation: winterConsultation,
      }),
    /missing_proposed_window/,
  );
});

test('mock date-specific timezone formatting covers DST offsets and IST equivalence', () => {
  assert.match(
    formatZonedDateTime(winterConsultation.requestedStartUtcISO, 'America/New_York'),
    /14 Jan 2026, 12:00 America\/New_York \(GMT-5\)/,
  );
  assert.match(
    formatZonedDateTime(summerConsultation.requestedStartUtcISO, 'Europe/Berlin'),
    /14 Jul 2026, 18:00 Europe\/Berlin \(GMT\+2\)/,
  );
  assert.match(
    formatMeetingWindow(
      winterConsultation.requestedStartUtcISO,
      winterConsultation.requestedEndUtcISO,
      'Asia/Kolkata',
    ),
    /22:30–23:00 Asia\/Kolkata \(GMT\+5:30\)/,
  );
  assert.equal(
    getZonedOffsetLabel('2026-07-14T16:00:00.000Z', 'Europe/Berlin'),
    'GMT+2',
  );
});

test('HTML escaping and plain-text alternatives are present for every rendered template', () => {
  assert.equal(escapeHtml('<a href="x">\'&</a>'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;');

  const rendered = [
    renderOwnerGeneralEnquiryEmail(generalEnquiry),
    renderOwnerConsultationRequestEmail(consultationEnquiry, winterConsultation),
    renderClientGeneralAcknowledgementEmail(generalEnquiry),
    renderClientConsultationAcknowledgementEmail(consultationEnquiry, winterConsultation),
    renderFutureConfirmedConsultationEmail({
      enquiry: consultationEnquiry,
      consultation: { ...winterConsultation, businessStatus: 'confirmed' },
      confirmedStartUtcISO: winterConsultation.requestedStartUtcISO,
      confirmedEndUtcISO: winterConsultation.requestedEndUtcISO,
      approvedAt: '2026-01-13T10:00:00.000Z',
      approvedByOwnerId: '44444444-4444-4444-8444-444444444444',
      googleCalendarEventId: 'calendar-event-123',
      googleMeetUrl: 'https://meet.google.com/abc-defg-hij',
      calendarStatus: 'synced',
      meetStatus: 'generated',
    }),
  ];

  for (const email of rendered) {
    assert.ok(email.html.length > 500);
    assert.ok(email.text.length > 200);
    assert.ok(email.text.includes('Talkreach Media'));
    assert.ok(email.text.includes('Open 24 Hours'));
  }
});

test('MIME generation is base64url encoded with plain-text and HTML alternatives', () => {
  const mime = buildMimeMessage({
    from: 'talkreachmedia@gmail.com',
    to: 'client@example.com',
    subject: 'Enquiry received ENQ-0123456789AB',
    html: '<p>Hello Asha</p>',
    text: 'Hello Asha',
    boundary: 'trm_boundary_0123456789abcdef',
  });
  const decoded = Buffer.from(mime.raw, 'base64url').toString('utf8');

  assert.match(decoded, /^From: talkreachmedia@gmail.com\r\n/);
  assert.match(decoded, /Subject: =\?UTF-8\?B\?/);
  assert.match(decoded, /Content-Type: multipart\/alternative; boundary="trm_boundary_0123456789abcdef"/);
  assert.match(decoded, /Content-Type: text\/plain; charset=UTF-8/);
  assert.match(decoded, /Content-Type: text\/html; charset=UTF-8/);
  assert.ok(decoded.includes('Hello Asha'));
  assert.ok(mime.byteLength > 0);
});

test('email header injection and invalid addresses are rejected', () => {
  assert.throws(
    () =>
      buildMimeMessage({
        from: 'talkreachmedia@gmail.com',
        to: 'client@example.com',
        subject: 'Hello\r\nBcc: victim@example.com',
        html: '<p>x</p>',
        text: 'x',
      }),
    /email_validation_failed:invalid_subject/,
  );

  assert.throws(
    () =>
      buildMimeMessage({
        from: 'talkreachmedia@gmail.com',
        to: 'client@example.com\r\nBcc: victim@example.com',
        subject: 'Hello',
        html: '<p>x</p>',
        text: 'x',
      }),
    /email_validation_failed:invalid_to/,
  );

  assert.equal(isSafeEmail('not-an-email'), false);
  assert.equal(isSafeEmail('client@example.com\nBcc: victim@example.com'), false);
  assert.equal(isSafeEmail('client@example.com'), true);
});

test('trusted recipient enforcement uses persisted owner and client addresses only', () => {
  const jobs = buildSubmissionNotificationJobs(generalEnquiry, null);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].recipientEmail, 'talkreachmedia@gmail.com');
  assert.equal(jobs[1].recipientEmail, 'asha@example.com');
  assert.equal(jobs[0].operationType, 'owner_enquiry');
  assert.equal(jobs[1].operationType, 'client_acknowledgement');
  assert.ok(NOTIFICATION_OPERATION_TYPES.includes(jobs[0].operationType));

  const consultationJobs = buildSubmissionNotificationJobs(
    consultationEnquiry,
    winterConsultation,
  );
  assert.equal(consultationJobs.length, 2);
  assert.ok(
    consultationJobs.some(
      (job) => job.templateKey === 'owner-consultation-request',
    ),
  );

  assert.throws(
    () =>
      buildSubmissionNotificationJobs(
        { ...generalEnquiry, email: 'bad@example.com\nBcc: victim@example.com' },
        null,
      ),
    /email_validation_failed:invalid_client_email/,
  );
});

test('duplicate notification prevention uses stable idempotency keys', () => {
  const first = buildSubmissionNotificationJobs(generalEnquiry, null);
  const second = buildSubmissionNotificationJobs(generalEnquiry, null);

  assert.deepEqual(
    first.map((job) => job.idempotencyKey),
    second.map((job) => job.idempotencyKey),
  );
  assert.doesNotThrow(() => assertUniqueNotificationJobs(first));
  assert.throws(
    () => assertUniqueNotificationJobs([...first, first[0]]),
    /notification_outbox_duplicate_key/,
  );
});

test('missing Gmail configuration and Google authorisation fail closed', () => {
  const emptyReadiness = getNotificationGmailReadiness({});
  assert.equal(emptyReadiness.configured, false);
  assert.equal(emptyReadiness.credentialsPresent, false);
  assert.equal(emptyReadiness.googleAuthorizationComplete, false);

  const fullyPopulatedEnv = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'public-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-key',
    OWNER_EMAIL: 'talkreachmedia@gmail.com',
    ENQUIRY_SUBMISSION_ENABLED: 'true',
    NOTIFICATION_DISPATCH_ENABLED: 'true',
    GMAIL_SENDER_EMAIL: 'talkreachmedia@gmail.com',
    GOOGLE_CLIENT_ID: 'client',
    GOOGLE_CLIENT_SECRET: 'secret',
    GOOGLE_REDIRECT_URI: 'https://example.invalid/oauth',
    GOOGLE_OAUTH_STATE_SECRET: 'state-secret',
    GOOGLE_REFRESH_TOKEN_ENCRYPTION_KEY: 'encryption-key',
    GOOGLE_REFRESH_TOKEN: 'refresh-token',
  };

  assert.equal(getNotificationGmailReadiness(fullyPopulatedEnv).configured, true);
  assert.equal(isNotificationDispatchAuthorized(fullyPopulatedEnv), false);
  assert.throws(
    () => assertNotificationDispatchAllowed(fullyPopulatedEnv),
    /dispatch_not_authorized/,
  );
});

test('retry classification never retries permanent or ambiguous outcomes', () => {
  assert.equal(classifyGmailHttpStatus(429).classification, 'retryable');
  assert.equal(classifyGmailHttpStatus(401).classification, 'permanent');
  assert.equal(classifyGmailHttpStatus(400).classification, 'permanent');
  assert.equal(classifyGmailNetworkFailure('timeout').classification, 'ambiguous');
  assert.equal(
    shouldRetryGmailFailure(classifyGmailNetworkFailure('timeout'), 0),
    false,
  );
  assert.equal(shouldRetryGmailFailure(classifyGmailHttpStatus(401), 0), false);
  assert.equal(shouldRetryGmailFailure(classifyGmailHttpStatus(429), 0), true);
  assert.equal(nextRetryDelaySeconds(9, () => 0, 5), null);

  const permanent = mapGmailResultToDeliveryState(
    { classification: 'permanent', code: 'authError' },
    0,
  );
  assert.equal(permanent.status, 'failed');
  assert.equal(permanent.nextRetryDelaySeconds, null);

  const retry = mapGmailResultToDeliveryState(
    { classification: 'retryable', code: 'rate_limited' },
    0,
  );
  assert.equal(retry.status, 'pending');
  assert.ok(retry.nextRetryDelaySeconds !== null && retry.nextRetryDelaySeconds >= 1);

  const ambiguous = mapGmailResultToDeliveryState(
    { classification: 'ambiguous', code: 'network_timeout' },
    0,
  );
  assert.equal(ambiguous.status, 'ambiguous');
  assert.equal(ambiguous.nextRetryDelaySeconds, null);
});

test('notification completion is bound to a fresh lease token', () => {
  const lease = {
    deliveryId: '22222222-2222-4222-8222-222222222222',
    claimToken: '33333333-3333-4333-8333-333333333333',
    workerId: 'worker-1',
    attemptCount: 1,
  };
  const update = {
    status: 'succeeded',
    nextRetryDelaySeconds: null,
    providerMessageId: 'provider-message-123',
    sanitisedErrorCode: null,
  };

  assert.deepEqual(buildNotificationCompletionCommand(lease, update), {
    p_delivery_id: lease.deliveryId,
    p_status: 'succeeded',
    p_claim_token: lease.claimToken,
    p_provider_message_id: 'provider-message-123',
    p_sanitised_error_code: null,
    p_retry_delay_seconds: null,
    p_worker_id: 'worker-1',
  });

  assert.throws(
    () => buildNotificationCompletionCommand({ ...lease, claimToken: 'old-token' }, update),
    /invalid_claim_token/,
  );
  assert.throws(
    () => buildNotificationCompletionCommand({ ...lease, workerId: '  ' }, update),
    /invalid_worker_id/,
  );
});

test('mock Gmail transport uses only injected fetch and classifies provider outcomes', async () => {
  const message = {
    from: 'talkreachmedia@gmail.com',
    to: 'asha@example.com',
    subject: 'Test message',
    html: '<p>Hello Asha</p>',
    text: 'Hello Asha',
  };
  const requests = [];
  const transport = createGmailHttpTransport({
    accessToken: 'access-token',
    timeoutMs: 1000,
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return new Response(JSON.stringify({ id: 'provider-message-123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const accepted = await transport.send(message);
  assert.deepEqual(accepted, {
    classification: 'accepted',
    providerMessageId: 'provider-message-123',
  });
  assert.equal(requests.length, 1);
  assert.equal(
    requests[0].url,
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
  );
  assert.equal(requests[0].init.method, 'POST');
  assert.match(requests[0].init.headers.Authorization, /^Bearer /);
  const raw = JSON.parse(requests[0].init.body).raw;
  assert.equal(typeof raw, 'string');
  assert.ok(raw.length > 0);
  assert.ok(!raw.includes('access-token'));

  const retryable = await createGmailHttpTransport({
    accessToken: 'access-token',
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ error: { errors: [{ reason: 'rateLimitExceeded' }] } }),
        { status: 429 },
      ),
  }).send(message);
  assert.equal(retryable.classification, 'retryable');

  const ambiguous = await createGmailHttpTransport({
    accessToken: 'access-token',
    fetchImpl: async () =>
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  }).send({
    ...message,
    subject: 'Second message',
  });
  assert.equal(ambiguous.classification, 'ambiguous');

  const networkFailure = await createGmailHttpTransport({
    accessToken: 'access-token',
    fetchImpl: async () => {
      throw new Error('simulated network failure');
    },
  }).send(message);
  assert.equal(networkFailure.classification, 'ambiguous');
});

test('Docker-free outbox migration source preserves history and uses atomic claiming', () => {
  const outboxSql = readFileSync(
    path.join(
      projectRoot,
      'supabase/migrations/202611270001_talkreach_notification_outbox.sql',
    ),
    'utf8',
  );

  assert.match(outboxSql, /alter table talkreach\.notification_deliveries/);
  assert.match(outboxSql, /trg_enquiries_notification_jobs/);
  assert.match(outboxSql, /trg_consultation_requests_notification_jobs/);
  assert.match(outboxSql, /for update skip locked/);
  assert.match(outboxSql, /leased_until_utc/);
  assert.match(outboxSql, /grant execute on function talkreach\.claim_notification_deliveries/);
  assert.match(outboxSql, /revoke all on function talkreach\.claim_notification_deliveries/);
  assert.ok(!/drop table/i.test(outboxSql));
  assert.ok(!/truncate table/i.test(outboxSql));
  assert.ok(!/reset database/i.test(outboxSql));

  const fenceSql = readFileSync(
    path.join(
      projectRoot,
      'supabase/migrations/202611280001_talkreach_notification_lease_fencing.sql',
    ),
    'utf8',
  );
  assert.match(fenceSql, /dispatch_phase/);
  assert.match(fenceSql, /lease_token/);
  assert.match(fenceSql, /finalise_expired_notification_leases/);
  assert.match(fenceSql, /start_notification_delivery/);
  assert.match(fenceSql, /complete_notification_delivery/);
  assert.match(fenceSql, /ambiguous/);
  assert.match(fenceSql, /for update skip locked/);
  assert.match(fenceSql, /drop function if exists talkreach\.complete_notification_delivery/);
  assert.ok(!/drop table/i.test(fenceSql));
  assert.ok(!/truncate table/i.test(fenceSql));
});

test('Gmail transport and gate source keep credentials server-only', () => {
  const transport = readFileSync(
    path.join(
      projectRoot,
      'src/server/notifications/gmail-transport.ts',
    ),
    'utf8',
  );
  const gates = readFileSync(
    path.join(projectRoot, 'src/lib/notification-gates.ts'),
    'utf8',
  );
  const envExample = readFileSync(
    path.join(projectRoot, '.env.example'),
    'utf8',
  );

  assert.match(transport, /import 'server-only'/);
  assert.match(
    transport,
    /https:\/\/www\.googleapis\.com\/auth\/gmail\.send/,
  );
  assert.match(transport, /buildMimeMessage/);
  assert.ok(!transport.includes('NEXT_PUBLIC_'));
  assert.ok(!transport.includes('console.log'));
  assert.ok(!gates.includes('NEXT_PUBLIC_GOOGLE'));
  assert.match(envExample, /NOTIFICATION_DISPATCH_ENABLED=false/);
  assert.match(envExample, /GMAIL_SENDER_EMAIL=/);
  assert.match(envExample, /GOOGLE_REFRESH_TOKEN=/);
  assert.match(envExample, /GOOGLE_OAUTH_BOOTSTRAP_ENABLED=false/);
  assert.match(envExample, /GOOGLE_INTEGRATION_READY=false/);
  assert.ok(!envExample.includes('GMAIL_APP_PASSWORD'));
  assert.ok(!envExample.includes('GOOGLE_GMAIL_ACCESS_TOKEN'));
});
