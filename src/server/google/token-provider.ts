import 'server-only';
import {
  GOOGLE_OAUTH_ENV_KEYS,
  GOOGLE_OAUTH_SCOPES,
  GOOGLE_OAUTH_TOKEN_ENDPOINT,
  GoogleOAuthConfigurationError,
  normaliseGoogleScopes,
} from './oauth-config.ts';
import {
  persistGoogleTokenSet,
  readGoogleTokenSet,
} from './token-store.ts';
import type { GoogleTokenSet } from './token-types.ts';

export interface GoogleAccessTokenProvider {
  getAccessToken(): Promise<string>;
}

export class GoogleTokenProviderError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleTokenProviderError';
  }
}

export function assertLeastPrivilegeScopes(scope: string): string[] {
  let canonical: string[];
  try {
    canonical = normaliseGoogleScopes(scope);
  } catch (error) {
    const code =
      error instanceof GoogleOAuthConfigurationError
        ? error.message
        : 'google_scopes_invalid';
    throw new GoogleTokenProviderError(code);
  }

  const allowed = new Set<string>(GOOGLE_OAUTH_SCOPES);
  const unique = new Set(canonical);
  if (canonical.some((value) => !allowed.has(value))) {
    throw new GoogleTokenProviderError('unexpected_google_scope');
  }
  for (const required of GOOGLE_OAUTH_SCOPES) {
    if (!unique.has(required)) {
      throw new GoogleTokenProviderError('missing_required_google_scope');
    }
  }
  return canonical;
}

function requireSafeToken(value: unknown, code: string): string {
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > 4096 ||
    /[\r\n\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new GoogleTokenProviderError(code);
  }
  return value;
}

function getClientCredentials(env: Record<string, string | undefined>): {
  clientId: string;
  clientSecret: string;
} {
  const clientId = env[GOOGLE_OAUTH_ENV_KEYS.clientId]?.trim();
  const clientSecret = env[GOOGLE_OAUTH_ENV_KEYS.clientSecret]?.trim();
  if (!clientId || !clientSecret) {
    throw new GoogleOAuthConfigurationError('missing_google_oauth_client');
  }
  return { clientId, clientSecret };
}

const refreshInFlight = new Map<string, Promise<string>>();

function getRefreshCacheKey(env: Record<string, string | undefined>): string {
  const store = env[GOOGLE_OAUTH_ENV_KEYS.tokenStorePath]?.trim() || 'default';
  const source = env[GOOGLE_OAUTH_ENV_KEYS.refreshToken]?.trim() ? 'env' : 'store';
  return `${source}:${store}`;
}

export function createGoogleTokenProvider(options: {
  env: Record<string, string | undefined>;
  fetchImpl?: typeof globalThis.fetch;
  now?: () => Date;
}): GoogleAccessTokenProvider {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const now = options.now ?? (() => new Date());

  return {
    async getAccessToken(): Promise<string> {
      const stored = await readGoogleTokenSet(options.env);
      if (!stored) {
        throw new GoogleTokenProviderError('google_authorization_missing');
      }
      const storedScopes = stored.scope
        ? assertLeastPrivilegeScopes(stored.scope)
        : [];

      const current = stored.accessToken;
      if (
        current &&
        stored.expiresAtMs !== null &&
        stored.expiresAtMs > now().getTime() + 60_000
      ) {
        return current;
      }

      const cacheKey = getRefreshCacheKey(options.env);
      const pending = refreshInFlight.get(cacheKey);
      if (pending) return pending;

      const refresh = (async () => {
        const { clientId, clientSecret } = getClientCredentials(options.env);
        const requestScope =
          storedScopes.length > 0
            ? storedScopes.join(' ')
            : GOOGLE_OAUTH_SCOPES.join(' ');
        let response: Response;
        try {
          response = await fetchImpl(GOOGLE_OAUTH_TOKEN_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              Accept: 'application/json',
            },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              grant_type: 'refresh_token',
              refresh_token: stored.refreshToken,
              scope: requestScope,
            }).toString(),
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(15_000),
          });
        } catch {
          throw new GoogleTokenProviderError('google_token_refresh_network_failure');
        }

        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok || !payload || typeof payload !== 'object') {
          throw new GoogleTokenProviderError('google_token_refresh_failed');
        }

        const body = payload as Record<string, unknown>;
        const accessToken = requireSafeToken(
          body.access_token,
          'google_access_token_invalid',
        );
        const tokenType = typeof body.token_type === 'string' ? body.token_type : '';
        if (tokenType.toLowerCase() !== 'bearer') {
          throw new GoogleTokenProviderError('google_token_type_invalid');
        }
        if (typeof body.scope !== 'string') {
          throw new GoogleTokenProviderError('google_refresh_scope_missing');
        }
        const grantedScopes = assertLeastPrivilegeScopes(body.scope);

        const expiresIn = body.expires_in;
        if (
          typeof expiresIn !== 'number' ||
          !Number.isFinite(expiresIn) ||
          expiresIn < 60 ||
          expiresIn > 86_400
        ) {
          throw new GoogleTokenProviderError('google_token_expiry_invalid');
        }

        const refreshToken =
          typeof body.refresh_token === 'string' && body.refresh_token.trim()
            ? requireSafeToken(body.refresh_token, 'google_refresh_token_invalid')
            : stored.refreshToken;

        const refreshed: GoogleTokenSet = {
          accessToken,
          refreshToken,
          tokenType: 'Bearer',
          scope: grantedScopes.join(' '),
          expiresAtMs: now().getTime() + expiresIn * 1000,
          ownerEmail: stored.ownerEmail,
        };

        await persistGoogleTokenSet(options.env, refreshed);
        return accessToken;
      })();

      refreshInFlight.set(cacheKey, refresh);
      try {
        return await refresh;
      } finally {
        if (refreshInFlight.get(cacheKey) === refresh) {
          refreshInFlight.delete(cacheKey);
        }
      }
    },
  };
}
