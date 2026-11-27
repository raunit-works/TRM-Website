import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  ownerAbandonedUnverifiedFactors,
  ownerCompleteFactors,
  ownerFactorCounts,
  OwnerMfaEnrollmentGuard,
  ownerMfaEnrollmentGuard,
  ownerMfaEnrollmentKey,
  OwnerMfaFactorDataError,
  ownerTotpFactors,
  ownerUnverifiedTotpFactors,
  ownerVerifiedTotpFactors,
} from '../src/server/owner/mfa-factors.ts';
import {
  InvalidOwnerQrError,
  normalizeOwnerQrDataUrl,
  OWNER_QR_DATA_URL_PREFIX,
  OWNER_QR_LIMITS,
} from '../src/server/owner/mfa-qr.ts';

const projectRoot = process.cwd();
const FACTOR_TIME = '2026-11-27T12:00:00.000Z';

const SYNTHETIC_QR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 2 2" shape-rendering="crispEdges"><rect width="2" height="2" fill="#fff"/><path d="M0 0h1v1H0zM1 1h1v1H1z" fill="#000"/></svg>';

function syntheticFactor(id, factorType, status, createdAt = FACTOR_TIME) {
  return {
    id,
    factor_type: factorType,
    status,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function syntheticProviderQr(rectangles = 4761) {
  const modules = Array.from({ length: rectangles }, (_, index) => {
    const x = index % 69;
    const y = Math.floor(index / 69);
    return `<rect x="${x}" y="${y}" width="1" height="1" fill="#000"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 69 69" shape-rendering="crispEdges"><rect width="69" height="69" fill="#fff"/>${modules}</svg>`;
}

function decodeCanonicalQr(dataUrl) {
  assert.ok(dataUrl.startsWith(OWNER_QR_DATA_URL_PREFIX));
  assert.equal(dataUrl.trimEnd(), dataUrl);
  return Buffer.from(dataUrl.slice(OWNER_QR_DATA_URL_PREFIX.length), 'base64').toString('utf8');
}

async function projectFile(relativePath) {
  return readFile(path.join(projectRoot, relativePath), 'utf8');
}

test('first-time MFA enrolment does not require active owner membership', async () => {
  const session = await projectFile('src/server/owner/session.ts');
  const actions = await projectFile('src/app/owner/actions.ts');
  const mfaPage = await projectFile('src/app/owner/mfa/page.tsx');

  assert.match(session, /if \(requireAal2\) \{/);
  assert.match(session, /owner_forbidden/);
  assert.match(actions, /readOwnerSession\(\{ requireAal2: false, allowRefresh: true \}\)/);
  assert.match(actions, /client\.auth\.mfa\.enroll/);
  assert.match(actions, /client\.auth\.mfa\.verify/);
  assert.match(mfaPage, /readOwnerSession\(\{ requireAal2: false, allowRefresh: false \}\)/);
});

test('provisioning guards exact identity, verified TOTP and existing valid membership', async () => {
  const script = await projectFile('scripts/provision-owner.mjs');

  assert.match(script, /matchingUserCount !== 1/);
  assert.match(script, /exact_owner_user_required/);
  assert.match(script, /email_confirmed_at/);
  assert.match(script, /factor_type === 'totp'/);
  assert.match(script, /status === 'verified'/);
  assert.match(script, /owner_profile_not_eligible/);
  assert.match(script, /active_owner_conflict/);
  assert.match(script, /\.is\('auth_user_id', null\)/);
  assert.match(script, /active_owner_profiles: finalActiveResult\.data\.length/);
  assert.match(script, /password_created: false/);
  assert.match(script, /password_or_secret_logged: false/);
  assert.doesNotMatch(script, /generatePassword|resetPassword|inviteUserByEmail/);
});

test('availability verification uses a service-only, slot-bound database operation', async () => {
  const migration = await projectFile(
    'supabase/migrations/202611300001_talkreach_owner_availability_trust_boundary.sql',
  );
  const approval = await projectFile('src/server/owner/approval.ts');
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.match(migration, /revoke all on function talkreach\.owner_record_availability_check/);
  assert.match(migration, /server_operation_required/);
  assert.match(migration, /owner_workspace_server/);
  assert.match(migration, /selected_start_utc/);
  assert.match(migration, /calendar_verification_slot_mismatch/);
  assert.match(migration, /calendar_verification_operation_mismatch/);
  assert.match(migration, /grant execute on function talkreach\.owner_record_server_availability_check/);
  assert.match(migration, /v_to := 'approval_processing'/);
  assert.doesNotMatch(migration, /v_to := 'confirmed'/);

  assert.match(approval, /createSupabaseServiceClient/);
  assert.match(approval, /owner_record_server_availability_check/);
  assert.match(approval, /ownerUserId: string/);
  assert.doesNotMatch(approval, /input\.client\.rpc\('owner_record_availability_check'/);
  assert.match(actions, /ownerUserId: session\.user\.id/);
});

test('owner CSRF validation is bound only to the validated session token', async () => {
  const session = await projectFile('src/server/owner/session.ts');
  const authorization = await projectFile('src/server/owner/authorization.ts');
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.doesNotMatch(session, /new Set<string>\(\[accessToken\]\)/);
  assert.doesNotMatch(session, /csrfTokens\.add\(/);
  assert.match(session, /const csrfTokens = refreshed \? \[accessToken, activeAccessToken\] : \[activeAccessToken\]/);
  assert.match(authorization, /assertOwnerMutationOrigin\(\)/);
  assert.match(authorization, /verifyOwnerCsrfToken\(accessToken, formData\.get\('csrf'\)\)/);
  assert.match(actions, /currentLevel !== "aal2"/);
});

test('owner session refresh is on demand and preserves CSRF across one legitimate rotation', async () => {
  const session = await projectFile('src/server/owner/session.ts');

  assert.match(session, /let userResult = await client\.auth\.getUser\(\);/);
  assert.match(session, /if \(\(userResult\.error \|\| !userResult\.data\.user\) && allowRefresh\)/);
  assert.match(session, /const rotated = await client\.auth\.refreshSession\(\);/);
  assert.match(session, /const csrfTokens = refreshed \? \[accessToken, activeAccessToken\] : \[activeAccessToken\]/);
  assert.doesNotMatch(session, /if \(allowRefresh\) \{\s*const refreshed = await client\.auth\.refreshSession\(\);/);
  assert.doesNotMatch(session, /csrfTokens\.add\(/);
});

test('MFA enrolment uses complete factor discovery and clears a newly created factor on failure', async () => {
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.match(actions, /ownerTotpFactors\(factorsResult\.data\)/);
  assert.match(actions, /ownerAbandonedUnverifiedFactors\(factorsResult\.data\)/);
  assert.match(actions, /ownerCompleteFactors\(factors\.data\)/);
  assert.doesNotMatch(actions, /(factorsResult|factors)\.data\?\.totp/);
  assert.doesNotMatch(actions, /Factors\([\s\S]{0,80}\.data\.(?:all|totp)/);
  assert.match(actions, /mfa_factor_name_conflict/);
  assert.match(actions, /mfa\.unenroll\(\{ factorId: factor\.id \}\)/);
  assert.match(actions, /async function retireCreatedEnrollmentFactor\(/);
  assert.match(actions, /created_factor_not_retirable/);
  assert.match(actions, /created_factor_still_present/);
  assert.match(actions, /return failAfterEnroll\(/);
  assert.match(actions, /mfa\.unenroll\(\{ factorId \}\)/);
  assert.match(actions, /mfa\.enroll\.verified_exists/);
  assert.match(actions, /normalizeOwnerQrDataUrl\(qrCode\)/);
  assert.match(actions, /factorId: enrolled\.data\.id/);
  assert.match(actions, /purpose: "enroll"/);
  assert.match(actions, /operation: "mfa\.enroll\.request"/);
  assert.match(actions, /sessionRefreshed: session\.refreshed/);
  assert.doesNotMatch(actions, /JSON\.stringify\(formData\)/);
});

test('MFA verification stays bound to the enrolled factor and persists aal2', async () => {
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.match(actions, /const factorId = context\.factorId/);
  assert.match(actions, /challenge\(\{ factorId \}\)/);
  assert.match(actions, /verify\(\{[\s\S]*?factorId,/);
  assert.match(actions, /currentLevel !== "aal2"/);
  assert.match(actions, /setOwnerSessionCookies\(\{[\s\S]*?current\.data\.session\.access_token/);
  assert.match(actions, /operation: "mfa\.verified"/);
  assert.doesNotMatch(actions, /if \(verification\.error\) \{\s*return \{ status: "error", message: "That authenticator code was not accepted\." \};/);
});

test('MFA UI clears stale errors, blocks duplicate submissions and shows only real QR data', async () => {
  const component = await projectFile('src/components/owner/OwnerMfaExperience.tsx');

  assert.match(component, /useActionState\(ownerVerifyMfa, INITIAL_MFA_STATE\)/);
  assert.match(component, /const activeState = pending \? INITIAL_MFA_STATE : state/);
  assert.match(component, /const activeEnrollment = enrolling \? INITIAL_ENROLLMENT_STATE : enrollment/);
  assert.match(component, /aria-busy=\{enrolling\}/);
  assert.match(component, /disabled=\{enrolling\}/);
  assert.match(component, /showQr \?/);
  assert.match(component, /Preparing QR code…/);
  assert.match(component, /setCancelled\(false\)/);
  assert.match(component, /setCancelled\(true\)/);
  assert.match(component, /visibleEnrollment/);
  assert.doesNotMatch(component, /placeholder/i);
});

test('public activation gates remain disabled in Phase 5.1 source', async () => {
  const envExample = await projectFile('.env.example');

  assert.doesNotMatch(envExample, /ENQUIRY_SUBMISSION_ENABLED=true/);
  assert.doesNotMatch(envExample, /CONSULTATION_BOOKING_ENABLED=true/);
  assert.match(envExample, /NOTIFICATION_DISPATCH_ENABLED=false/);
  assert.match(envExample, /GOOGLE_INTEGRATION_READY=false/);
  assert.match(envExample, /GOOGLE_OAUTH_BOOTSTRAP_ENABLED=false/);
});

test('installed SDK extracted factor data cannot hide an unverified factor', () => {
  const verified = syntheticFactor('verified-1', 'totp', 'verified');
  const unverified = syntheticFactor('unverified-1', 'totp', 'unverified', '2026-11-26T20:45:16.978Z');
  const phone = syntheticFactor('phone-1', 'phone', 'verified');
  const data = { all: [verified, unverified, phone], totp: [verified] };

  assert.deepEqual(ownerCompleteFactors(data), [verified, unverified, phone]);
  assert.deepEqual(ownerTotpFactors(data), [verified, unverified]);
  assert.deepEqual(ownerVerifiedTotpFactors(data), [verified]);
  assert.deepEqual(ownerUnverifiedTotpFactors(data), [unverified]);
});

test('factor discovery helper reads extracted data and fails closed on wrapper or malformed data', () => {
  const factor = syntheticFactor('factor-1', 'totp', 'unverified');
  const wrapped = { data: { all: [factor], totp: [] } };

  assert.throws(() => ownerCompleteFactors(wrapped), OwnerMfaFactorDataError);
  assert.throws(() => ownerCompleteFactors(null), OwnerMfaFactorDataError);
  assert.throws(() => ownerCompleteFactors({ all: [{}] }), OwnerMfaFactorDataError);
  assert.throws(() => ownerTotpFactors({ all: null }), OwnerMfaFactorDataError);
});

test('abandoned-factor discovery preserves verified factors and recent active enrolments', () => {
  const verified = syntheticFactor('verified-1', 'totp', 'verified');
  const abandoned = syntheticFactor(
    'abandoned-1',
    'totp',
    'unverified',
    '2026-11-27T11:30:00.000Z',
  );
  const active = syntheticFactor('active-1', 'totp', 'unverified', '2026-11-27T11:59:00.000Z');
  const data = { all: [verified, abandoned, active], totp: [verified] };
  const now = Date.parse(FACTOR_TIME);

  assert.deepEqual(ownerAbandonedUnverifiedFactors(data, now), [abandoned]);
  assert.deepEqual(ownerVerifiedTotpFactors(data), [verified]);
  assert.deepEqual(ownerFactorCounts(ownerTotpFactors(data)), {
    totp: 3,
    verifiedTotp: 1,
    unverifiedTotp: 2,
  });
});

test('concurrent enrolment attempts cannot both acquire the owner guard', () => {
  const guard = new OwnerMfaEnrollmentGuard();
  const key = ownerMfaEnrollmentKey('owner-id');

  assert.equal(guard.tryAcquire(key), true);
  assert.equal(guard.tryAcquire(key), false);
  guard.release(key);
  assert.equal(guard.tryAcquire(key), true);
  assert.match(ownerMfaEnrollmentKey('owner-id'), /^owner-mfa-enroll:/);
});

test('raw QR SVG with trailing newline normalises to a canonical data URL', () => {
  const canonical = normalizeOwnerQrDataUrl(`${SYNTHETIC_QR_SVG}\r\n  `);

  assert.equal(decodeCanonicalQr(canonical), SYNTHETIC_QR_SVG);
  assert.ok(canonical.startsWith(OWNER_QR_DATA_URL_PREFIX));
  assert.equal(canonical.trimEnd(), canonical);
});

test('provider-scale SVG with XML preamble and utf-8 data URL is accepted without double encoding', () => {
  const svg = syntheticProviderQr(4761);
  const preamble = `﻿<?xml version="1.0" encoding="UTF-8"?>\r\n<!-- generated by synthetic provider -->\n  `;
  const encoded = `data:image/svg+xml;utf-8,${encodeURIComponent(`${preamble}${svg}`)}`;

  assert.ok(encoded.length > 100_000);
  assert.ok(encoded.length <= OWNER_QR_LIMITS.encodedInput);

  const canonical = normalizeOwnerQrDataUrl(encoded);
  assert.equal(decodeCanonicalQr(canonical), svg);
  assert.ok(canonical.length <= OWNER_QR_LIMITS.canonicalOutput);
  assert.equal(canonical.includes('%3Csvg'), false);
  assert.equal(canonical.includes(preamble), false);
});

test('charset and percent-encoded SVG data URLs normalise to the same canonical data URL', () => {
  const utf8Encoded = `data:image/svg+xml;utf8,${encodeURIComponent(`${SYNTHETIC_QR_SVG}\n`)}`;
  const charsetEncoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SYNTHETIC_QR_SVG)}`;
  const base64Encoded = `data:image/svg+xml;base64,${Buffer.from(SYNTHETIC_QR_SVG, 'utf8').toString('base64')}`;
  const expected = normalizeOwnerQrDataUrl(SYNTHETIC_QR_SVG);

  assert.equal(normalizeOwnerQrDataUrl(utf8Encoded), expected);
  assert.equal(normalizeOwnerQrDataUrl(charsetEncoded), expected);
  assert.equal(normalizeOwnerQrDataUrl(base64Encoded), expected);
  assert.equal(decodeCanonicalQr(expected), SYNTHETIC_QR_SVG);
});

test('oversized QR input and malformed or unsafe SVG representations are rejected', () => {
  const oversized = `data:image/svg+xml;utf8,${'x'.repeat(OWNER_QR_LIMITS.encodedInput + 1)}`;
  const malformed = [
    oversized,
    'https://example.com/qr.svg',
    'data:image/png;base64,iVBORw0KGgo=',
    '<script>alert(1)</script>',
    'data:image/svg+xml;base64,!!!!',
    'data:image/svg+xml;utf8,%ZZ',
    'data:image/svg+xml;charset=iso-8859-1,PHN2Zy8+',
    `${SYNTHETIC_QR_SVG.replace('<svg ', '<!DOCTYPE svg><svg ')}`,
    `${SYNTHETIC_QR_SVG.replace('<svg ', '<svg onclick="x()">')}`,
    SYNTHETIC_QR_SVG.replace('fill="#000"', 'fill="url(https://example.com/x)"'),
    SYNTHETIC_QR_SVG.replace('fill="#000"', 'fill="&amp;"'),
  ];
  for (const value of malformed) {
    assert.throws(
      () => normalizeOwnerQrDataUrl(value),
      (error) => error instanceof InvalidOwnerQrError && !error.message.includes(value),
    );
  }

  const marker = 'otpauth://totp/TalkReach:owner?secret=SYNTHETIC_DO_NOT_USE';
  const unsafe = `${SYNTHETIC_QR_SVG.replace('<svg ', `<svg data-secret="${marker}" `)}\n`;
  assert.throws(
    () => normalizeOwnerQrDataUrl(unsafe),
    (error) =>
      error instanceof InvalidOwnerQrError &&
      !error.message.includes(marker) &&
      !error.message.includes('SYNTHETIC'),
  );
});

test('verification challenge binds to the exact factor from the complete collection', async () => {
  const active = syntheticFactor('new-enrollment', 'totp', 'unverified');
  const verified = syntheticFactor('other-verified', 'totp', 'verified');
  const data = { all: [verified, active], totp: [verified] };
  const found = ownerTotpFactors(data).find((factor) => factor.id === active.id);
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.equal(found?.id, active.id);
  assert.match(actions, /ownerTotpFactors\(factors\.data\)\.find/);
  assert.match(actions, /challenge\(\{ factorId \}\)/);
  assert.match(actions, /verify\(\{[\s\S]*?factorId,/);
});

test('MFA UI and server actions preserve private QR and AAL boundaries', async () => {
  const actions = await projectFile('src/app/owner/actions.ts');
  const component = await projectFile('src/components/owner/OwnerMfaExperience.tsx');
  const session = await projectFile('src/server/owner/session.ts');

  assert.doesNotMatch(component, /from ['"]next\/image['"]/);
  assert.match(component, /<img\b/);
  assert.match(component, /@next\/next\/no-img-element/);
  assert.match(component, /onError=\{\(\) => setQrFailed\(true\)\}/);
  assert.match(component, /bg-white p-4/);
  assert.doesNotMatch(component, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(component, /localStorage/);
  assert.match(component, /cancelOwnerMfaEnrollment/);
  assert.match(actions, /export async function cancelOwnerMfaEnrollment/);
  assert.doesNotMatch(actions, /JSON\.stringify\(qrCode\)/);
  assert.doesNotMatch(actions, /JSON\.stringify\(formData\)/);
  assert.match(session, /currentLevel !== 'aal2'/);
});

test('owner sign-out requires AAL2 and clears every session cookie', async () => {
  const actions = await projectFile('src/app/owner/actions.ts');
  const session = await projectFile('src/server/owner/session.ts');

  assert.match(actions, /readOwnerSession\(\{ requireAal2: true, allowRefresh: false \}\)/);
  assert.match(actions, /assertOwnerMutationRequest\(formData, result\.session\.csrfTokens\)/);
  assert.match(actions, /result\.session\.client\.auth\.signOut\(\)/);
  assert.match(actions, /clearOwnerSessionCookies\(\)/);
  assert.match(actions, /clearOwnerContextCookie\(\)/);
  assert.match(actions, /reason=signed_out/);
  assert.match(session, /export async function clearOwnerSessionCookies/);
  assert.match(session, /export async function clearOwnerContextCookie/);
});

test('approval RPC enforces idempotency, row locking and approval_processing finality', async () => {
  const migration = await projectFile(
    'supabase/migrations/202611300001_talkreach_owner_availability_trust_boundary.sql',
  );
  const actions = await projectFile('src/app/owner/actions.ts');

  assert.match(migration, /'status', 'duplicate'/);
  assert.match(migration, /for update/);
  assert.match(migration, /v_from <> 'pending_approval'/);
  assert.match(migration, /v_to := 'approval_processing'/);
  assert.match(migration, /confirmed_start_utc = null/);
  assert.match(migration, /google_calendar_event_id = null/);
  assert.match(migration, /google_meet_url = null/);
  assert.match(migration, /'final_confirmation', false/);
  assert.match(actions, /owner_decide_consultation/);
});

test('private-note RPC keeps note text out of audit metadata', async () => {
  const migration = await projectFile(
    'supabase/migrations/202611290001_talkreach_owner_workspace.sql',
  );

  assert.match(migration, /create or replace function talkreach\.owner_record_note/);
  assert.match(migration, /talkreach\.assert_owner_aal2\(\)/);
  assert.match(migration, /char_length\(btrim\(coalesce\(p_note, ''\)\)\) not between 1 and 2000/);
  assert.match(migration, /insert into talkreach\.owner_private_notes/);
  assert.match(migration, /'owner_private_note_added'/);
  assert.match(
    migration,
    /'owner_private_note_added'[\s\S]*?jsonb_build_object\(\s*'correlation_id'[\s\S]*?'outcome', 'recorded'/,
  );
  assert.doesNotMatch(
    migration,
    /'owner_private_note_added'[\s\S]*?jsonb_build_object\([^;]{0,400}p_note/,
  );
});
