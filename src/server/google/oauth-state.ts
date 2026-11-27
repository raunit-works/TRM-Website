import 'server-only';
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import {
  GOOGLE_OAUTH_COOKIE_PATH,
  GOOGLE_OAUTH_STATE_TTL_SECONDS,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  GoogleOAuthConfigurationError,
} from './oauth-config.ts';

type StatePayload = {
  id: string;
  createdAt: number;
  codeChallenge: string;
};

type VerifierPayload = {
  id: string;
  codeVerifier: string;
};

export type GoogleOAuthState = {
  state: string;
  codeChallenge: string;
  codeVerifier: string;
  stateCookieValue: string;
  verifierCookieValue: string;
  maxAge: number;
};

export type VerifiedGoogleOAuthState = {
  id: string;
  codeVerifier: string;
};

const consumedStates = new Map<string, number>();

function base64Url(value: string | Buffer): string {
  return Buffer.from(value)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

function fromBase64Url(value: string): Buffer {
  return Buffer.from(value.replaceAll('-', '+').replaceAll('_', '/'), 'base64');
}

function sign(value: string, secret: string): string {
  return base64Url(createHmac('sha256', secret).update(value).digest());
}

function encodeSignedPayload(payload: object, secret: string): string {
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded, secret)}`;
}

function decodeSignedPayload<T>(
  token: string | null | undefined,
  secret: string,
): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const expected = sign(parts[0], secret);
  const providedBuffer = fromBase64Url(parts[1]);
  const expectedBuffer = fromBase64Url(expected);
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(fromBase64Url(parts[0]).toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as T;
  } catch {
    return null;
  }
}

function pruneConsumedStates(nowMs: number): void {
  for (const [id, createdAt] of consumedStates) {
    if (nowMs - createdAt > GOOGLE_OAUTH_STATE_TTL_SECONDS * 1000) {
      consumedStates.delete(id);
    }
  }
}

export function createGoogleOAuthState(
  secret: string,
  now: Date = new Date(),
): GoogleOAuthState {
  const id = base64Url(randomBytes(24));
  const codeVerifier = base64Url(randomBytes(32));
  const codeChallenge = base64Url(createHash('sha256').update(codeVerifier).digest());
  const createdAt = now.getTime();
  const statePayload: StatePayload = { id, createdAt, codeChallenge };
  const verifierPayload: VerifierPayload = { id, codeVerifier };

  pruneConsumedStates(createdAt);
  consumedStates.set(id, createdAt);

  return {
    state: encodeSignedPayload(statePayload, secret),
    codeChallenge,
    codeVerifier,
    stateCookieValue: encodeSignedPayload(statePayload, secret),
    verifierCookieValue: encodeSignedPayload(verifierPayload, secret),
    maxAge: GOOGLE_OAUTH_STATE_TTL_SECONDS,
  };
}

export function verifyGoogleOAuthState(input: {
  secret: string;
  state: string | null;
  stateCookie: string | null;
  verifierCookie: string | null;
  now?: Date;
}): VerifiedGoogleOAuthState {
  const nowMs = (input.now ?? new Date()).getTime();
  pruneConsumedStates(nowMs);

  const state = decodeSignedPayload<StatePayload>(input.state, input.secret);
  const stateCookie = decodeSignedPayload<StatePayload>(input.stateCookie, input.secret);
  const verifierCookie = decodeSignedPayload<VerifierPayload>(
    input.verifierCookie,
    input.secret,
  );

  if (
    !state ||
    !stateCookie ||
    !verifierCookie ||
    typeof state.id !== 'string' ||
    typeof state.createdAt !== 'number' ||
    typeof state.codeChallenge !== 'string' ||
    typeof verifierCookie.codeVerifier !== 'string'
  ) {
    throw new GoogleOAuthConfigurationError('oauth_state_invalid');
  }

  if (
    state.id !== stateCookie.id ||
    state.codeChallenge !== stateCookie.codeChallenge ||
    state.id !== verifierCookie.id
  ) {
    throw new GoogleOAuthConfigurationError('oauth_state_mismatch');
  }

  if (
    !Number.isFinite(state.createdAt) ||
    nowMs - state.createdAt > GOOGLE_OAUTH_STATE_TTL_SECONDS * 1000 ||
    state.createdAt > nowMs + 60_000
  ) {
    throw new GoogleOAuthConfigurationError('oauth_state_expired');
  }

  const expectedChallenge = base64Url(
    createHash('sha256').update(verifierCookie.codeVerifier).digest(),
  );
  if (expectedChallenge !== state.codeChallenge) {
    throw new GoogleOAuthConfigurationError('oauth_verifier_mismatch');
  }

  if (!consumedStates.delete(state.id)) {
    throw new GoogleOAuthConfigurationError('oauth_state_replayed');
  }

  return { id: state.id, codeVerifier: verifierCookie.codeVerifier };
}

export function parseOAuthCookie(
  cookieHeader: string | null | undefined,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const index = pair.indexOf('=');
    if (index < 0) continue;
    if (pair.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(pair.slice(index + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export function buildOAuthCookie(
  name: string,
  value: string,
  maxAge: number,
  secure: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${GOOGLE_OAUTH_COOKIE_PATH}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildOAuthCookieDeletion(name: string, secure: boolean): string {
  const parts = [
    `${name}=`,
    `Path=${GOOGLE_OAUTH_COOKIE_PATH}`,
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export const OAUTH_COOKIE_NAMES = {
  state: 'trm_google_oauth_state',
  verifier: GOOGLE_OAUTH_VERIFIER_COOKIE,
} as const;
