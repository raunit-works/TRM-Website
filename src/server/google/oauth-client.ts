import 'server-only';
import {
  GOOGLE_OAUTH_AUTHORIZATION_ENDPOINT,
  GOOGLE_OAUTH_SCOPES,
  GOOGLE_OAUTH_TOKEN_ENDPOINT,
  GOOGLE_USERINFO_ENDPOINT,
  GoogleOAuthConfigurationError,
  type GoogleOAuthConfig,
} from './oauth-config.ts';
import { assertLeastPrivilegeScopes } from './token-provider.ts';
import type { GoogleTokenSet } from './token-types.ts';

export type ExchangedGoogleTokens = Omit<
  GoogleTokenSet,
  'accessToken' | 'refreshToken'
> & {
  accessToken: string;
  refreshToken: string;
};

export class GoogleOAuthClientError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleOAuthClientError';
  }
}

export function buildGoogleAuthorizationUrl(input: {
  config: GoogleOAuthConfig;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL(GOOGLE_OAUTH_AUTHORIZATION_ENDPOINT);
  url.searchParams.set('client_id', input.config.clientId);
  url.searchParams.set('redirect_uri', input.config.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
  url.searchParams.set('state', input.state);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'false');
  return url.toString();
}

function requireSafeString(value: unknown, code: string, maxLength = 4096): string {
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > maxLength ||
    /[\r\n\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new GoogleOAuthClientError(code);
  }
  return value;
}

export async function exchangeGoogleAuthorizationCode(input: {
  config: GoogleOAuthConfig;
  code: string;
  codeVerifier: string;
  fetchImpl?: typeof globalThis.fetch;
}): Promise<ExchangedGoogleTokens> {
  const code = requireSafeString(input.code, 'oauth_code_invalid', 512);
  const codeVerifier = requireSafeString(
    input.codeVerifier,
    'oauth_verifier_invalid',
    256,
  );
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await fetchImpl(GOOGLE_OAUTH_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        client_id: input.config.clientId,
        client_secret: input.config.clientSecret,
        code,
        code_verifier: codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: input.config.redirectUri,
      }).toString(),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleOAuthClientError('oauth_exchange_network_failure');
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || typeof payload !== 'object') {
    throw new GoogleOAuthClientError('oauth_exchange_failed');
  }

  const body = payload as Record<string, unknown>;
  const accessToken = requireSafeString(body.access_token, 'oauth_access_token_invalid');
  const refreshToken = requireSafeString(
    body.refresh_token,
    'oauth_refresh_token_missing',
  );
  const tokenType = typeof body.token_type === 'string' ? body.token_type : '';
  if (tokenType.toLowerCase() !== 'bearer') {
    throw new GoogleOAuthClientError('oauth_token_type_invalid');
  }
  if (typeof body.scope !== 'string') {
    throw new GoogleOAuthClientError('oauth_scope_missing');
  }
  const grantedScopes = assertLeastPrivilegeScopes(body.scope);

  const expiresIn = body.expires_in;
  if (
    typeof expiresIn !== 'number' ||
    !Number.isFinite(expiresIn) ||
    expiresIn < 60 ||
    expiresIn > 86_400
  ) {
    throw new GoogleOAuthClientError('oauth_token_expiry_invalid');
  }

  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    scope: grantedScopes.join(' '),
    expiresAtMs: Date.now() + expiresIn * 1000,
    ownerEmail: null,
  };
}

export async function fetchGoogleOwnerIdentity(input: {
  accessToken: string;
  expectedEmail: string;
  fetchImpl?: typeof globalThis.fetch;
}): Promise<{ email: string; subject: string }> {
  const accessToken = requireSafeString(
    input.accessToken,
    'google_access_token_invalid',
  );
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await fetchImpl(GOOGLE_USERINFO_ENDPOINT, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GoogleOAuthClientError('owner_identity_network_failure');
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || typeof payload !== 'object') {
    throw new GoogleOAuthClientError('owner_identity_failed');
  }

  const body = payload as Record<string, unknown>;
  if (body.email_verified !== true) {
    throw new GoogleOAuthClientError('owner_email_unverified');
  }
  const email = requireSafeString(body.email, 'owner_email_invalid', 320).toLowerCase();
  const subject = requireSafeString(body.sub, 'owner_subject_invalid', 256);
  if (email !== input.expectedEmail.toLowerCase()) {
    throw new GoogleOAuthClientError('owner_email_not_allowed');
  }

  return { email, subject };
}

export function assertOAuthProviderError(error: unknown): void {
  if (
    error instanceof GoogleOAuthConfigurationError ||
    error instanceof GoogleOAuthClientError
  ) {
    return;
  }
  throw new GoogleOAuthClientError('oauth_unexpected_failure');
}
