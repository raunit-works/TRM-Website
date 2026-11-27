import { createClient } from '@supabase/supabase-js';

const AUTHORIZED_OWNER_EMAIL = 'talkreachmedia@gmail.com';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(reason) {
  console.log(JSON.stringify({ ok: false, reason }));
  process.exit(1);
}

function parseArguments(argv) {
  let authUserId = '';
  let confirm = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--auth-user-id') {
      authUserId = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    if (argument === '--confirm') {
      confirm = true;
      continue;
    }
    fail('invalid_arguments');
  }
  if (!UUID_PATTERN.test(authUserId)) fail('invalid_auth_user_id');
  if (!confirm) fail('confirmation_required');
  return authUserId;
}

function loadEnvironment() {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) fail('environment_not_loaded');
  }
}

function requireEnvironment() {
  const keys = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'OWNER_SESSION_SECRET',
  ];
  if (keys.some((key) => !process.env[key])) fail('missing_environment');
  if (process.env.OWNER_EMAIL !== AUTHORIZED_OWNER_EMAIL) fail('owner_email_mismatch');
  if ((process.env.OWNER_SESSION_SECRET ?? '').length < 44) fail('weak_session_secret');
}

async function main() {
  const authUserId = parseArguments(process.argv.slice(2));
  loadEnvironment();
  requireEnvironment();

  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      db: { schema: 'talkreach' },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { 'x-application-name': 'talkreach-owner-provisioning' } },
    },
  );

  let matchingUserCount = 0;
  for (let page = 1; page <= 50; page += 1) {
    const usersResult = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (usersResult.error) fail('auth_users_unavailable');
    matchingUserCount += usersResult.data.users.filter(
      (user) => user.email === AUTHORIZED_OWNER_EMAIL,
    ).length;
    if (usersResult.data.users.length < 200) break;
    if (page === 50) fail('auth_user_scan_limit');
  }
  if (matchingUserCount !== 1) fail('exact_owner_user_required');

  const userResult = await client.auth.admin.getUserById(authUserId);
  if (userResult.error || !userResult.data.user) fail('owner_auth_user_not_found');

  const user = userResult.data.user;
  if (user.email !== AUTHORIZED_OWNER_EMAIL) fail('owner_email_mismatch');
  if (!user.email_confirmed_at) fail('owner_email_not_confirmed');

  const factorsResult = await client.auth.admin.mfa.listFactors({ userId: authUserId });
  if (factorsResult.error) fail('mfa_factors_unavailable');
  const verifiedTotp = (factorsResult.data?.factors ?? []).some(
    (factor) => factor.factor_type === 'totp' && factor.status === 'verified',
  );
  if (!verifiedTotp) fail('verified_totp_required');

  const profileResult = await client
    .from('owner_profiles')
    .select('id,auth_user_id,email,active,mfa_enforced')
    .eq('email', AUTHORIZED_OWNER_EMAIL)
    .maybeSingle();
  if (profileResult.error || !profileResult.data) fail('owner_profile_missing');
  if (
    profileResult.data.auth_user_id &&
    profileResult.data.auth_user_id !== authUserId
  ) {
    fail('owner_profile_already_linked');
  }

  const alreadyLinked = profileResult.data.auth_user_id === authUserId;
  if (
    alreadyLinked &&
    (!profileResult.data.active || !profileResult.data.mfa_enforced)
  ) {
    fail('owner_profile_not_eligible');
  }

  const activeResult = await client
    .from('owner_profiles')
    .select('id,auth_user_id')
    .eq('email', AUTHORIZED_OWNER_EMAIL)
    .eq('active', true)
    .eq('mfa_enforced', true);
  if (activeResult.error) fail('owner_profile_check_failed');
  if (
    activeResult.data.length > 1 ||
    (activeResult.data.length === 1 && activeResult.data[0].auth_user_id !== authUserId)
  ) {
    fail('active_owner_conflict');
  }

  let finalProfile = profileResult.data;
  if (!alreadyLinked) {
    const updateResult = await client
      .from('owner_profiles')
      .update({
        auth_user_id: authUserId,
        active: true,
        mfa_enforced: true,
      })
      .eq('id', profileResult.data.id)
      .is('auth_user_id', null)
      .eq('active', false)
      .eq('mfa_enforced', false)
      .select('id,auth_user_id,active,mfa_enforced')
      .maybeSingle();
    if (updateResult.error || !updateResult.data) fail('owner_profile_update_failed');
    finalProfile = updateResult.data;
  }

  const finalActiveResult = await client
    .from('owner_profiles')
    .select('id,auth_user_id')
    .eq('email', AUTHORIZED_OWNER_EMAIL)
    .eq('active', true)
    .eq('mfa_enforced', true);
  if (finalActiveResult.error || finalActiveResult.data.length !== 1) {
    fail('active_owner_profile_count_invalid');
  }
  if (finalActiveResult.data[0].auth_user_id !== authUserId) fail('active_owner_mismatch');

  console.log(JSON.stringify({
    ok: true,
    email_exact: true,
    email_confirmed: true,
    verified_totp: true,
    exact_email_user_count: matchingUserCount,
    already_linked: alreadyLinked,
    unchanged_existing_membership: alreadyLinked,
    active: finalProfile.active,
    mfa_enforced: finalProfile.mfa_enforced,
    active_owner_profiles: finalActiveResult.data.length,
    password_created: false,
    password_or_secret_logged: false,
  }));
}

main().catch(() => fail('unexpected_error'));
