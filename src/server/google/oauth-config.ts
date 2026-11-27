import 'server-only';

export const GOOGLE_OAUTH_AUTHORIZATION_ENDPOINT =
  'https://accounts.google.com/o/oauth2/v2/auth' as const;
export const GOOGLE_OAUTH_TOKEN_ENDPOINT =
  'https://oauth2.googleapis.com/token' as const;
export const GOOGLE_USERINFO_ENDPOINT =
  'https://openidconnect.googleapis.com/v1/userinfo' as const;
export const GOOGLE_FREE_BUSY_ENDPOINT =
  'https://www.googleapis.com/calendar/v3/freeBusy' as const;
export const GOOGLE_CALENDAR_EVENTS_API_BASE =
  'https://www.googleapis.com/calendar/v3/calendars' as const;
export const GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE =
  'https://www.googleapis.com/auth/calendar.events.owned' as const;

export const GOOGLE_OAUTH_CALLBACK_PATH =
  '/api/google/oauth/callback' as const;
export const GOOGLE_OAUTH_STATE_COOKIE =
  'trm_google_oauth_state' as const;
export const GOOGLE_OAUTH_VERIFIER_COOKIE =
  'trm_google_oauth_verifier' as const;
export const GOOGLE_OAUTH_COOKIE_PATH =
  '/api/google/oauth' as const;
export const GOOGLE_OAUTH_STATE_TTL_SECONDS = 600 as const;
export const GOOGLE_OWNER_EMAIL =
  'talkreachmedia@gmail.com' as const;

export const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.freebusy',
  GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
] as const;

const GOOGLE_SCOPE_ALIASES: Record<string, string> = {
  openid: 'openid',
  email: 'email',
  'userinfo.email': 'email',
  'https://www.googleapis.com/auth/userinfo.email': 'email',
  'gmail.send': 'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.send': 'https://www.googleapis.com/auth/gmail.send',
  'calendar.freebusy': 'https://www.googleapis.com/auth/calendar.freebusy',
  'https://www.googleapis.com/auth/calendar.freebusy':
    'https://www.googleapis.com/auth/calendar.freebusy',
  'calendar.events.owned': GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
  'https://www.googleapis.com/auth/calendar.events.owned':
    GOOGLE_CALENDAR_EVENTS_OWNED_SCOPE,
};

export function normaliseGoogleScopes(scope: string): string[] {
  const granted = scope.trim().split(/\s+/).filter(Boolean);
  if (granted.length === 0) {
    throw new GoogleOAuthConfigurationError('google_scopes_missing');
  }
  if (new Set(granted).size !== granted.length) {
    throw new GoogleOAuthConfigurationError('duplicate_google_scopes');
  }
  return [...new Set(granted.map((value) => GOOGLE_SCOPE_ALIASES[value] ?? value))];
}

export const GOOGLE_OAUTH_ENV_KEYS = {
  clientId: 'GOOGLE_CLIENT_ID',
  clientSecret: 'GOOGLE_CLIENT_SECRET',
  redirectUri: 'GOOGLE_REDIRECT_URI',
  stateSecret: 'GOOGLE_OAUTH_STATE_SECRET',
  refreshTokenEncryptionKey: 'GOOGLE_REFRESH_TOKEN_ENCRYPTION_KEY',
  refreshToken: 'GOOGLE_REFRESH_TOKEN',
  tokenStorePath: 'GOOGLE_TOKEN_STORE_PATH',
  bootstrapEnabled: 'GOOGLE_OAUTH_BOOTSTRAP_ENABLED',
  integrationReady: 'GOOGLE_INTEGRATION_READY',
  calendarId: 'GOOGLE_CALENDAR_ID',
  allowedOwnerEmail: 'GOOGLE_ALLOWED_OWNER_EMAIL',
} as const;

export type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  stateSecret: string;
};

export class GoogleOAuthConfigurationError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleOAuthConfigurationError';
  }
}

function readRequired(
  env: Record<string, string | undefined>,
  key: string,
): string {
  const value = env[key]?.trim();
  if (!value) {
    throw new GoogleOAuthConfigurationError(`missing_${key.toLowerCase()}`);
  }
  return value;
}

export function isLoopbackOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    const hostname = url.hostname.toLowerCase();
    const loopback =
      hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
    const port = url.port || (url.protocol === 'https:' ? '443' : '80');
    return loopback && url.protocol === 'http:' && (port === '3000' || port === '3200');
  } catch {
    return false;
  }
}

export function isLocalOAuthRequestUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    return isLoopbackOrigin(url.origin);
  } catch {
    return false;
  }
}

export function getGoogleOAuthConfig(
  env: Record<string, string | undefined>,
): GoogleOAuthConfig {
  const config = {
    clientId: readRequired(env, GOOGLE_OAUTH_ENV_KEYS.clientId),
    clientSecret: readRequired(env, GOOGLE_OAUTH_ENV_KEYS.clientSecret),
    redirectUri: readRequired(env, GOOGLE_OAUTH_ENV_KEYS.redirectUri),
    stateSecret: readRequired(env, GOOGLE_OAUTH_ENV_KEYS.stateSecret),
  };

  if (!isLoopbackOrigin(config.redirectUri)) {
    throw new GoogleOAuthConfigurationError('redirect_uri_not_loopback');
  }

  try {
    const callback = new URL(config.redirectUri);
    if (callback.pathname !== GOOGLE_OAUTH_CALLBACK_PATH || callback.search || callback.hash) {
      throw new GoogleOAuthConfigurationError('redirect_uri_path_mismatch');
    }
  } catch (error) {
    if (error instanceof GoogleOAuthConfigurationError) throw error;
    throw new GoogleOAuthConfigurationError('redirect_uri_invalid');
  }

  if (Buffer.byteLength(config.stateSecret, 'utf8') < 32) {
    throw new GoogleOAuthConfigurationError('state_secret_too_short');
  }

  return config;
}

export function getGoogleAllowedOwnerEmail(
  env: Record<string, string | undefined>,
): string {
  const configured = env[GOOGLE_OAUTH_ENV_KEYS.allowedOwnerEmail]?.trim();
  return configured && configured.toLowerCase() === GOOGLE_OWNER_EMAIL
    ? configured
    : GOOGLE_OWNER_EMAIL;
}

export function isGoogleOAuthBootstrapEnabled(
  env: Record<string, string | undefined>,
): boolean {
  return env[GOOGLE_OAUTH_ENV_KEYS.bootstrapEnabled] === 'true';
}

export function isGoogleOAuthBootstrapRequestAllowed(
  env: Record<string, string | undefined>,
  rawUrl: string,
): boolean {
  return (
    env.NODE_ENV !== 'production' &&
    isLocalOAuthRequestUrl(rawUrl) &&
    isGoogleOAuthBootstrapEnabled(env)
  );
}
