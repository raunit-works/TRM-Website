import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { assertOwnerSecurityConfigured, AUTHORIZED_OWNER_EMAIL } from './config.ts';
import { signOwnerContext } from './session-security.ts';
import { SUPABASE_ENV_KEYS } from '../supabase.ts';
import { TALKREACH_SCHEMA, type Database, type OwnerProfileRow } from '../../types/database.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

const COOKIE_KEYS = {
  accessToken: 'trm_owner_v1_access',
  refreshToken: 'trm_owner_v1_refresh',
  context: 'trm_owner_v1_context',
} as const;

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

type OwnerSessionDiagnostic = {
  operation: 'session.read';
  reason: string;
  requireAal2: boolean;
  allowRefresh: boolean;
  sessionPresent: boolean;
  refreshed: boolean;
  currentLevel?: string | null;
  aalClaim?: string;
  claims?: {
    email?: string;
    emailVerifiedType?: string;
    emailVerifiedValue?: string;
    subMatchesUser?: boolean;
    role?: string;
  };
  profileErrorCode?: string;
  profileErrorMessage?: string;
};

function ownerJwtAal(token: string | undefined): string | undefined {
  if (!token) return undefined;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return undefined;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return typeof payload.aal === 'string' ? payload.aal : undefined;
  } catch {
    return undefined;
  }
}

function ownerJwtClaims(token: string | undefined, userId: string) {
  const empty = {};
  if (!token) return empty;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return empty;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const emailVerified = payload.email_verified;
    return {
      email: typeof payload.email === 'string' ? payload.email : undefined,
      emailVerifiedType: emailVerified === undefined ? undefined : typeof emailVerified,
      emailVerifiedValue: emailVerified === undefined ? undefined : String(emailVerified),
      subMatchesUser: payload.sub === userId,
      role: typeof payload.role === 'string' ? payload.role : undefined,
    };
  } catch {
    return empty;
  }
}

function logOwnerSessionDiagnostic(input: OwnerSessionDiagnostic): void {
  if (process.env.NODE_ENV === 'production') return;
  console.warn('[owner-session]', JSON.stringify(input));
}

export type OwnerSession = {
  user: User;
  client: TalkreachClient;
  accessToken: string;
  refreshToken: string;
  csrfTokens: readonly string[];
  refreshed: boolean;
  profile: OwnerProfileRow | null;
};

export type OwnerSessionRead =
  | { status: 'authorized'; session: OwnerSession }
  | { status: 'mfa_required'; session: OwnerSession }
  | { status: 'unauthenticated'; reason: string };

function createAnonClient(): TalkreachClient {
  assertOwnerSecurityConfigured();
  const url = process.env[SUPABASE_ENV_KEYS.url];
  const publishableKey = process.env[SUPABASE_ENV_KEYS.publishableKey];
  if (!url || !publishableKey) throw new Error('supabase_not_configured');

  return createClient<Database, typeof TALKREACH_SCHEMA>(url, publishableKey, {
    db: { schema: TALKREACH_SCHEMA },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { 'x-application-name': 'talkreach-owner-workspace' },
    },
  });
}

export async function setOwnerSessionCookies(input: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_KEYS.accessToken, input.accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: 60 * 60,
  });
  store.set(COOKIE_KEYS.refreshToken, input.refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearOwnerSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_KEYS.accessToken);
  store.delete(COOKIE_KEYS.refreshToken);
  store.delete(COOKIE_KEYS.context);
}

export async function setOwnerContextCookie(context: {
  purpose: 'challenge' | 'enroll';
  factorId?: string;
  challengeId?: string;
  next?: string;
  expiresAt: number;
}): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_KEYS.context, signOwnerContext(context), {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60,
  });
}

export async function clearOwnerContextCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_KEYS.context);
}

export async function readOwnerContextCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(COOKIE_KEYS.context)?.value;
}

export async function readOwnerSession(input: {
  requireAal2?: boolean;
  allowRefresh?: boolean;
} = {}): Promise<OwnerSessionRead> {
  const requireAal2 = input.requireAal2 ?? true;
  const allowRefresh = input.allowRefresh ?? false;
  const store = await cookies();
  const accessToken = store.get(COOKIE_KEYS.accessToken)?.value;
  const refreshToken = store.get(COOKIE_KEYS.refreshToken)?.value;
  let refreshed = false;

  if (!accessToken || !refreshToken) {
    logOwnerSessionDiagnostic({
      operation: 'session.read',
      reason: 'missing_session',
      requireAal2,
      allowRefresh,
      sessionPresent: false,
      refreshed,
    });
    return { status: 'unauthenticated', reason: 'missing_session' };
  }

  let activeAccessToken = accessToken;
  let activeRefreshToken = refreshToken;
  const client = createAnonClient();

  const sessionResult = await client.auth.setSession({
    access_token: activeAccessToken,
    refresh_token: activeRefreshToken,
  });
  if (sessionResult.error || !sessionResult.data.session) {
    logOwnerSessionDiagnostic({
      operation: 'session.read',
      reason: 'invalid_session',
      requireAal2,
      allowRefresh,
      sessionPresent: true,
      refreshed,
    });
    return { status: 'unauthenticated', reason: 'invalid_session' };
  }

  let userResult = await client.auth.getUser();
  if ((userResult.error || !userResult.data.user) && allowRefresh) {
    const rotated = await client.auth.refreshSession();
    if (!rotated.error && rotated.data.session) {
      activeAccessToken = rotated.data.session.access_token;
      activeRefreshToken = rotated.data.session.refresh_token ?? activeRefreshToken;
      refreshed = true;
      await setOwnerSessionCookies({
        accessToken: activeAccessToken,
        refreshToken: activeRefreshToken,
      });
      userResult = await client.auth.getUser();
    }
  }

  if (userResult.error || !userResult.data.user) {
    logOwnerSessionDiagnostic({
      operation: 'session.read',
      reason: 'expired_session',
      requireAal2,
      allowRefresh,
      sessionPresent: true,
      refreshed,
      aalClaim: ownerJwtAal(activeAccessToken),
    });
    return { status: 'unauthenticated', reason: 'expired_session' };
  }
  const csrfTokens = refreshed ? [accessToken, activeAccessToken] : [activeAccessToken];
  const user = userResult.data.user;
  if (
    user.email !== AUTHORIZED_OWNER_EMAIL ||
    !user.email_confirmed_at
  ) {
    logOwnerSessionDiagnostic({
      operation: 'session.read',
      reason: 'identity_mismatch',
      requireAal2,
      allowRefresh,
      sessionPresent: true,
      refreshed,
      aalClaim: ownerJwtAal(activeAccessToken),
    });
    return { status: 'unauthenticated', reason: 'identity_mismatch' };
  }

  let profile: OwnerProfileRow | null = null;
  if (requireAal2) {
    const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error || assurance.data?.currentLevel !== 'aal2') {
      logOwnerSessionDiagnostic({
        operation: 'session.read',
        reason: 'mfa_required',
        requireAal2,
        allowRefresh,
        sessionPresent: true,
        refreshed,
        currentLevel: assurance.data?.currentLevel,
        aalClaim: ownerJwtAal(activeAccessToken),
      });
      return {
        status: 'mfa_required',
        session: {
          user,
          client,
          accessToken: activeAccessToken,
          refreshToken: activeRefreshToken,
          csrfTokens,
          refreshed,
          profile,
        },
      };
    }

    const profileResult = await client
      .from('owner_profiles')
      .select('id,auth_user_id,email,display_name,active,mfa_enforced,created_at,updated_at')
      .eq('auth_user_id', user.id)
      .eq('email', AUTHORIZED_OWNER_EMAIL)
      .eq('active', true)
      .eq('mfa_enforced', true)
      .maybeSingle();

    if (profileResult.error || !profileResult.data) {
      logOwnerSessionDiagnostic({
        operation: 'session.read',
        reason: 'owner_forbidden',
        requireAal2,
        allowRefresh,
        sessionPresent: true,
        refreshed,
        currentLevel: assurance.data.currentLevel,
        aalClaim: ownerJwtAal(activeAccessToken),
        claims: ownerJwtClaims(activeAccessToken, user.id),
        profileErrorCode: profileResult.error?.code,
        profileErrorMessage: profileResult.error?.message,
      });
      return { status: 'unauthenticated', reason: 'owner_forbidden' };
    }
    profile = profileResult.data;
  }

  return {
    status: requireAal2 ? 'authorized' : 'mfa_required',
    session: {
      user,
      client,
      accessToken: activeAccessToken,
      refreshToken: activeRefreshToken,
      csrfTokens,
      refreshed,
      profile,
    },
  };
}

export async function requireOwnerPage(): Promise<OwnerSession> {
  const result = await readOwnerSession({ requireAal2: true, allowRefresh: false });
  if (result.status === 'authorized') return result.session;
  if (result.status === 'mfa_required') redirect('/owner/mfa?reason=verification_required');
  redirect('/owner/login?reason=session_required');
}
