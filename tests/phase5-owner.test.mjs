import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

import { getOwnerSecurityStatus } from '../src/server/owner/config.ts';
import {
  createOwnerCsrfToken,
  safeOwnerNextPath,
  signOwnerContext,
  verifyOwnerContext,
  verifyOwnerCsrfToken,
} from '../src/server/owner/session-security.ts';

const projectRoot = process.cwd();
const ownerSecret = 'owner-session-secret-that-is-at-least-thirty-two-bytes-long';
const ownerEmail = 'talkreachmedia@gmail.com';

async function projectFile(relativePath) {
  return readFile(path.join(projectRoot, relativePath), 'utf8');
}

function securityEnv(overrides = {}) {
  return {
    OWNER_EMAIL: ownerEmail,
    OWNER_SESSION_SECRET: ownerSecret,
    ...overrides,
  };
}

test('owner security config requires the exact authorised mailbox and strong session secret', () => {
  const status = getOwnerSecurityStatus(securityEnv());
  assert.equal(status.configured, true);
  assert.equal(status.ownerEmailExact, true);
  assert.equal(status.sessionSecretConfigured, true);

  const wrongEmail = getOwnerSecurityStatus(securityEnv({ OWNER_EMAIL: 'owner@example.com' }));
  assert.equal(wrongEmail.configured, false);
  assert.ok(wrongEmail.missing.includes('OWNER_EMAIL'));

  const shortSecret = getOwnerSecurityStatus(securityEnv({ OWNER_SESSION_SECRET: 'short' }));
  assert.equal(shortSecret.configured, false);
  assert.ok(shortSecret.missing.includes('OWNER_SESSION_SECRET'));
});

test('signed owner context rejects tampering and expiry', () => {
  process.env.OWNER_EMAIL = ownerEmail;
  process.env.OWNER_SESSION_SECRET = ownerSecret;

  const context = {
    purpose: 'challenge',
    factorId: 'factor-123',
    challengeId: 'challenge-456',
    next: '/owner/consultations/CON-ABCDEF123456',
    expiresAt: Date.now() + 60_000,
  };
  const signed = signOwnerContext(context);
  assert.deepEqual(verifyOwnerContext(signed), context);

  const [payload, signature] = signed.split('.');
  const altered = `${payload}x.${signature}`;
  assert.equal(verifyOwnerContext(altered), null);
  assert.equal(verifyOwnerContext(`${payload}.${signature}.extra`), null);

  assert.equal(
    verifyOwnerContext(signOwnerContext({ ...context, expiresAt: Date.now() - 1 })),
    null,
  );
});

test('owner CSRF token is bound to the access token and rejects invalid values', () => {
  process.env.OWNER_EMAIL = ownerEmail;
  process.env.OWNER_SESSION_SECRET = ownerSecret;

  const token = createOwnerCsrfToken('access-token-a');
  assert.equal(verifyOwnerCsrfToken('access-token-a', token), true);
  assert.equal(verifyOwnerCsrfToken('access-token-b', token), false);
  assert.equal(verifyOwnerCsrfToken('access-token-a', `${token}x`), false);
  assert.equal(verifyOwnerCsrfToken('access-token-a', 123), false);
});

test('owner redirects only accept internal owner paths', () => {
  assert.equal(safeOwnerNextPath('/owner/consultations/CON-ABCDEF123456'), '/owner/consultations/CON-ABCDEF123456');
  assert.equal(safeOwnerNextPath('/owner'), '/owner');
  assert.equal(safeOwnerNextPath('https://example.com/owner'), '/owner');
  assert.equal(safeOwnerNextPath('/owner?next=bad'), '/owner');
  assert.equal(safeOwnerNextPath('/owner#fragment'), '/owner');
  assert.equal(safeOwnerNextPath('/consultations'), '/owner');
  assert.equal(safeOwnerNextPath('/owner\nSet-Cookie:unsafe'), '/owner');
});

test('owner migration keeps RLS, append-only audit history and approval finality boundaries', async () => {
  const migration = await projectFile('supabase/migrations/202611290001_talkreach_owner_workspace.sql');
  assert.match(migration, /add column if not exists availability_verification jsonb/);
  assert.match(migration, /consultation_requests_availability_verification_check/);
  assert.match(migration, /create table if not exists talkreach\.owner_private_notes/);
  assert.match(migration, /create policy owner_private_notes_owner_select/);
  assert.match(migration, /create or replace function talkreach\.assert_owner_aal2/);
  assert.match(migration, /create or replace function talkreach\.owner_decide_consultation/);
  assert.match(migration, /create or replace function talkreach\.owner_record_note/);
  assert.doesNotMatch(migration, /v_to := 'confirmed'/);
  assert.match(migration, /v_to := 'approval_processing'/);
  assert.match(migration, /availability_verification -\>\> 'status'/);
  assert.match(migration, /calendar_verification_missing/);
  assert.match(migration, /revoke all on function talkreach\.owner_decide_consultation/);
  assert.match(migration, /grant execute on function talkreach\.owner_decide_consultation/);
  assert.match(migration, /google_calendar_event_id = null/);
  assert.match(migration, /google_meet_url = null/);
});

test('owner emails use private review links and never expose token-style URLs', async () => {
  const source = await projectFile('src/lib/email-templates.ts');
  const format = await projectFile('src/lib/email-format.ts');
  assert.match(format, /createOwnerReviewLink/);
  assert.match(format, /\/owner\/consultations\/\$\{publicReference\}/);
  assert.match(source, /createOwnerReviewLink\(consultation\.consultationReference\)/);
  assert.doesNotMatch(source, /owner-approval\/[A-Za-z]/);
  assert.match(source, /multi-factor/i);
});

test('owner server actions require aal2, origin, CSRF and verified availability before approval', async () => {
  const actions = await projectFile('src/app/owner/actions.ts');
  assert.match(actions, /requireAuthorizedOwner\(\)/);
  assert.match(actions, /assertOwnerMutationRequest\(formData, session\.csrfTokens\)/);
  assert.match(actions, /assertOwnerMutationOrigin\(\)/);
  assert.match(actions, /currentLevel !== "aal2"/);
  assert.match(actions, /verifyConsultationAvailabilityForOwner/);
  assert.match(actions, /owner_decide_consultation/);
  assert.match(actions, /owner_record_note/);
  assert.doesNotMatch(actions, /business_status.*confirmed|'confirmed'/);
  assert.doesNotMatch(actions, /sendEmail|createEvent|createMeet|meet\.google\.com/);
  assert.doesNotMatch(actions, /GOOGLE_CLIENT_SECRET|SUPABASE_SERVICE_ROLE_KEY|OWNER_SESSION_SECRET/);
});

test('owner provisioning never creates passwords, sends invites or prints secrets', async () => {
  const script = await projectFile('scripts/provision-owner.mjs');
  assert.match(script, /--auth-user-id/);
  assert.match(script, /--confirm/);
  assert.match(script, /confirmation_required/);
  assert.match(script, /getUserById\(authUserId\)/);
  assert.match(script, /email_confirmed_at/);
  assert.match(script, /factor_type === 'totp'/);
  assert.match(script, /status === 'verified'/);
  assert.match(script, /mfa_enforced: true/);
  assert.match(script, /password_or_secret_logged: false/);
  assert.doesNotMatch(script, /generatePassword|resetPassword|inviteUserByEmail/);
  assert.doesNotMatch(script, /console\.log\([^;]*(process\.env|authUserId|user\.email|factor)/);
});

test('owner workspace is private, dynamic and leaves public activation gates disabled', async () => {
  const layout = await projectFile('src/app/owner/layout.tsx');
  const loginPage = await projectFile('src/app/owner/login/page.tsx');
  const dashboard = await projectFile('src/app/owner/page.tsx');
  const envExample = await projectFile('.env.example');

  assert.match(layout, /robots: \{ index: false, follow: false \}/);
  assert.match(loginPage, /export const dynamic = 'force-dynamic'/);
  assert.match(dashboard, /requireOwnerPage\(\)/);
  assert.match(envExample, /OWNER_SESSION_SECRET=/);
  assert.match(envExample, /GOOGLE_OAUTH_BOOTSTRAP_ENABLED=false/);
  assert.match(envExample, /GOOGLE_INTEGRATION_READY=false/);
  assert.match(envExample, /NOTIFICATION_DISPATCH_ENABLED=false/);
});
