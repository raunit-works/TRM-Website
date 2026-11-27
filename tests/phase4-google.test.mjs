import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { Buffer } from 'node:buffer';
import { rangesOverlap } from '../src/lib/availability.ts';
import { consultationConfig } from '../src/lib/consultation-config.ts';
import {
  GOOGLE_OAUTH_CALLBACK_PATH,
  GOOGLE_OAUTH_SCOPES,
  getGoogleOAuthConfig,
  isGoogleOAuthBootstrapRequestAllowed,
  isLocalOAuthRequestUrl,
} from '../src/server/google/oauth-config.ts';
import {
  buildGoogleAuthorizationUrl,
  exchangeGoogleAuthorizationCode,
  fetchGoogleOwnerIdentity,
} from '../src/server/google/oauth-client.ts';
import {
  createGoogleOAuthState,
  parseOAuthCookie,
  verifyGoogleOAuthState,
} from '../src/server/google/oauth-state.ts';
import {
  assertLeastPrivilegeScopes,
  createGoogleTokenProvider,
} from '../src/server/google/token-provider.ts';
import {
  readGoogleTokenSet,
  writeGoogleTokenSet,
} from '../src/server/google/token-store.ts';
import { createGoogleGmailTransport } from '../src/server/notifications/gmail-transport.ts';
import { getGoogleBusyRanges } from '../src/server/google/calendar-freebusy.ts';
import { classifyCalendarHttpStatus } from '../src/server/google/calendar-error-policy.ts';
import { getAuthorizedAvailabilityWithGoogleBusy } from '../src/server/availability.ts';

const projectRoot = process.cwd();
const stateSecret = 'state-secret-that-is-at-least-thirty-two-bytes-long';
const clientId = 'local-client-id';
const clientSecret = 'local-client-secret';
const redirectUri = `http://localhost:3200${GOOGLE_OAUTH_CALLBACK_PATH}`;
const scope = GOOGLE_OAUTH_SCOPES.join(' ');

function baseEnv() {
  return {
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
    GOOGLE_REDIRECT_URI: redirectUri,
    GOOGLE_OAUTH_STATE_SECRET: stateSecret,
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('Google OAuth config accepts only exact local callback origins', () => {
  const config = getGoogleOAuthConfig(baseEnv());
  assert.equal(config.clientId, clientId);
  assert.equal(config.redirectUri, redirectUri);
  assert.ok(
    isLocalOAuthRequestUrl('http://localhost:3200/api/google/oauth/callback?code=abc'),
  );
  assert.ok(
    !isLocalOAuthRequestUrl('https://talkreachmedia.com/api/google/oauth/callback'),
  );
  assert.ok(
    isLocalOAuthRequestUrl('http://localhost:3200/api/google/oauth/start'),
  );

  assert.throws(
    () =>
      getGoogleOAuthConfig({
        ...baseEnv(),
        GOOGLE_REDIRECT_URI: 'https://example.com/api/google/oauth/callback',
      }),
    /redirect_uri_not_loopback/,
  );
  assert.throws(
    () =>
      getGoogleOAuthConfig({
        ...baseEnv(),
        GOOGLE_REDIRECT_URI: 'http://localhost:3200/wrong',
      }),
    /redirect_uri_path_mismatch/,
  );
  assert.throws(
    () => getGoogleOAuthConfig({ ...baseEnv(), GOOGLE_OAUTH_STATE_SECRET: 'short' }),
    /state_secret_too_short/,
  );

  const allowedEnv = {
    ...baseEnv(),
    GOOGLE_OAUTH_BOOTSTRAP_ENABLED: 'true',
    NODE_ENV: 'development',
  };
  assert.ok(
    isGoogleOAuthBootstrapRequestAllowed(
      allowedEnv,
      'http://localhost:3200/api/google/oauth/start',
    ),
  );
  assert.ok(
    !isGoogleOAuthBootstrapRequestAllowed(
      { ...allowedEnv, NODE_ENV: 'production' },
      'http://localhost:3200/api/google/oauth/start',
    ),
  );
  assert.ok(
    !isGoogleOAuthBootstrapRequestAllowed(
      allowedEnv,
      'https://talkreachmedia.com/api/google/oauth/start',
    ),
  );
  assert.ok(
    !isGoogleOAuthBootstrapRequestAllowed(
      { ...allowedEnv, GOOGLE_OAUTH_BOOTSTRAP_ENABLED: 'false' },
      'http://localhost:3200/api/google/oauth/start',
    ),
  );
});

test('authorization URL requests only least-privilege offline scopes with PKCE', () => {
  const url = new URL(
    buildGoogleAuthorizationUrl({
      config: getGoogleOAuthConfig(baseEnv()),
      state: 'signed-state',
      codeChallenge: 'challenge',
    }),
  );

  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('access_type'), 'offline');
  assert.equal(url.searchParams.get('prompt'), 'consent');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('code_challenge'), 'challenge');
  assert.equal(url.searchParams.get('scope'), scope);
  const requestedScopes = url.searchParams.get('scope')?.split(/\s+/) ?? [];
  assert.ok(!requestedScopes.includes('gmail.readonly'));
  assert.ok(!requestedScopes.includes('https://www.googleapis.com/auth/calendar.events'));
  assert.ok(requestedScopes.includes('https://www.googleapis.com/auth/calendar.events.owned'));
  assert.ok(!requestedScopes.includes('gmail.modify'));
});

test('OAuth state is signed, single-use and PKCE-bound', () => {
  const created = createGoogleOAuthState(stateSecret);
  const cookieHeader = `trm_google_oauth_state=${encodeURIComponent(created.stateCookieValue)}; trm_google_oauth_verifier=${encodeURIComponent(created.verifierCookieValue)}`;
  const verified = verifyGoogleOAuthState({
    secret: stateSecret,
    state: created.state,
    stateCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_state'),
    verifierCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_verifier'),
  });
  assert.equal(verified.codeVerifier, created.codeVerifier);

  assert.throws(
    () =>
      verifyGoogleOAuthState({
        secret: stateSecret,
        state: created.state,
        stateCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_state'),
        verifierCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_verifier'),
      }),
    /oauth_state_replayed/,
  );

  const tamperedState = `${created.state.slice(0, -1)}${created.state.endsWith('A') ? 'B' : 'A'}`;
  assert.throws(
    () =>
      verifyGoogleOAuthState({
        secret: stateSecret,
        state: tamperedState,
        stateCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_state'),
        verifierCookie: parseOAuthCookie(cookieHeader, 'trm_google_oauth_verifier'),
      }),
    /oauth_state_invalid/,
  );

  const fresh = createGoogleOAuthState(stateSecret, new Date(Date.now() - 601_000));
  assert.throws(
    () =>
      verifyGoogleOAuthState({
        secret: stateSecret,
        state: fresh.state,
        stateCookie: fresh.stateCookieValue,
        verifierCookie: fresh.verifierCookieValue,
      }),
    /oauth_state_expired/,
  );
});

test('scope assertions normalise aliases and reject excess or missing Google scopes', () => {
  assert.doesNotThrow(() => assertLeastPrivilegeScopes(scope));
  assert.deepEqual(
    assertLeastPrivilegeScopes(
      [
        'openid',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/calendar.freebusy',
        'calendar.events.owned',
      ].join(' '),
    ),
    [...GOOGLE_OAUTH_SCOPES],
  );
  assert.throws(
    () => assertLeastPrivilegeScopes(`${scope} ${scope.split(' ')[0]}`),
    /duplicate_google_scopes/,
  );
  assert.throws(
    () => assertLeastPrivilegeScopes(`${scope} https://www.googleapis.com/auth/gmail.readonly`),
    /unexpected_google_scope/,
  );
  assert.throws(
    () => assertLeastPrivilegeScopes(GOOGLE_OAUTH_SCOPES.slice(0, 2).join(' ')),
    /missing_required_google_scope/,
  );
});

test('OAuth code exchange and owner identity use injected fetch only', async () => {
  const exchangeRequests = [];
  const tokens = await exchangeGoogleAuthorizationCode({
    config: getGoogleOAuthConfig(baseEnv()),
    code: 'authorization-code',
    codeVerifier: 'pkce-verifier',
    fetchImpl: async (url, init) => {
      exchangeRequests.push({ url, init });
      return jsonResponse({
        access_token: 'short-lived-access-token',
        refresh_token: 'encrypted-refresh-token',
        token_type: 'Bearer',
        expires_in: 3600,
        scope,
      });
    },
  });
  assert.equal(tokens.accessToken, 'short-lived-access-token');
  assert.equal(tokens.refreshToken, 'encrypted-refresh-token');
  assert.equal(exchangeRequests.length, 1);
  assert.match(exchangeRequests[0].init.body, /code_verifier=pkce-verifier/);
  assert.match(exchangeRequests[0].init.body, /grant_type=authorization_code/);

  const identityRequests = [];
  const identity = await fetchGoogleOwnerIdentity({
    accessToken: tokens.accessToken,
    expectedEmail: 'talkreachmedia@gmail.com',
    fetchImpl: async (url, init) => {
      identityRequests.push({ url, init });
      return jsonResponse({
        sub: 'owner-subject-123',
        email: 'talkreachmedia@gmail.com',
        email_verified: true,
      });
    },
  });
  assert.equal(identity.email, 'talkreachmedia@gmail.com');
  assert.equal(identity.subject, 'owner-subject-123');
  assert.equal(identityRequests[0].init.headers.Authorization, 'Bearer short-lived-access-token');

  await assert.rejects(
    () =>
      fetchGoogleOwnerIdentity({
        accessToken: tokens.accessToken,
        expectedEmail: 'talkreachmedia@gmail.com',
        fetchImpl: async () =>
          jsonResponse({
            sub: 'attacker-subject',
            email: 'attacker@example.com',
            email_verified: true,
          }),
      }),
    /owner_email_not_allowed/,
  );

  await assert.rejects(
    () =>
      exchangeGoogleAuthorizationCode({
        config: getGoogleOAuthConfig(baseEnv()),
        code: 'authorization-code',
        codeVerifier: 'pkce-verifier',
        fetchImpl: async () =>
          jsonResponse({
            access_token: 'short-lived-access-token',
            refresh_token: 'encrypted-refresh-token',
            token_type: 'Bearer',
            expires_in: 3600,
            scope: `${scope} https://www.googleapis.com/auth/calendar`,
          }),
      }),
    /unexpected_google_scope/,
  );
});

test('refresh tokens are encrypted at rest and refresh is scope-bound', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'trm-google-token-'));
  const tokenPath = path.join(directory, 'oauth.json');
  const env = {
    ...baseEnv(),
    GOOGLE_TOKEN_STORE_PATH: tokenPath,
    GOOGLE_REFRESH_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
  };

  try {
    await writeGoogleTokenSet(env, {
      accessToken: 'stored-access-token',
      refreshToken: 'stored-refresh-token',
      tokenType: 'Bearer',
      scope,
      expiresAtMs: Date.parse('2026-11-27T11:00:00.000Z'),
      ownerEmail: 'talkreachmedia@gmail.com',
    });

    const raw = await readFile(tokenPath, 'utf8');
    assert.ok(!raw.includes('stored-refresh-token'));
    const stored = await readGoogleTokenSet(env);
    assert.equal(stored?.refreshToken, 'stored-refresh-token');

    const refreshRequests = [];
    const provider = createGoogleTokenProvider({
      env,
      now: () => new Date('2026-11-27T12:00:00.000Z'),
      fetchImpl: async (url, init) => {
        refreshRequests.push({ url, init });
        return jsonResponse({
          access_token: 'refreshed-access-token',
          refresh_token: 'rotated-refresh-token',
          token_type: 'Bearer',
          expires_in: 3600,
          scope,
        });
      },
    });
    assert.equal(await provider.getAccessToken(), 'refreshed-access-token');
    assert.equal(refreshRequests.length, 1);
    assert.match(refreshRequests[0].init.body, /grant_type=refresh_token/);

    const afterRefresh = await readGoogleTokenSet(env);
    assert.equal(afterRefresh?.refreshToken, 'rotated-refresh-token');
    assert.equal(afterRefresh?.accessToken, 'refreshed-access-token');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('concurrent token refreshes are coalesced into one provider request', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'trm-google-concurrent-'));
  const tokenPath = path.join(directory, 'oauth.json');
  const env = {
    ...baseEnv(),
    GOOGLE_TOKEN_STORE_PATH: tokenPath,
    GOOGLE_REFRESH_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 11).toString('base64'),
  };

  try {
    await writeGoogleTokenSet(env, {
      accessToken: 'stale-access-token',
      refreshToken: 'stale-refresh-token',
      tokenType: 'Bearer',
      scope,
      expiresAtMs: Date.now() - 1,
      ownerEmail: 'talkreachmedia@gmail.com',
    });

    const refreshRequests = [];
    const provider = createGoogleTokenProvider({
      env,
      fetchImpl: async (url, init) => {
        refreshRequests.push({ url, init });
        await new Promise((resolve) => setTimeout(resolve, 20));
        return jsonResponse({
          access_token: 'single-flight-access-token',
          refresh_token: 'single-flight-refresh-token',
          token_type: 'Bearer',
          expires_in: 3600,
          scope,
        });
      },
    });

    const [first, second] = await Promise.all([
      provider.getAccessToken(),
      provider.getAccessToken(),
    ]);
    assert.equal(first, 'single-flight-access-token');
    assert.equal(second, 'single-flight-access-token');
    assert.equal(refreshRequests.length, 1);
    const stored = await readGoogleTokenSet(env);
    assert.equal(stored?.refreshToken, 'single-flight-refresh-token');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('refresh rejects missing or excess scopes', async () => {
  const env = {
    ...baseEnv(),
    GOOGLE_REFRESH_TOKEN: 'refresh-token-from-env',
  };
  const provider = createGoogleTokenProvider({
    env,
    fetchImpl: async () =>
      jsonResponse({
        access_token: 'refreshed-access-token',
        token_type: 'Bearer',
        expires_in: 3600,
        scope: `${scope} https://mail.google.com/`,
      }),
  });
  await assert.rejects(() => provider.getAccessToken(), /unexpected_google_scope/);
});

test('provider-backed Gmail transport injects a refreshed bearer token', async () => {
  const requests = [];
  const transport = createGoogleGmailTransport({
    tokenProvider: {
      async getAccessToken() {
        return 'short-lived-access-token';
      },
    },
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return jsonResponse({ id: 'gmail-message-id' });
    },
  });

  const result = await transport.send({
    from: 'talkreachmedia@gmail.com',
    to: 'client@example.com',
    subject: 'Test',
    html: '<p>Test</p>',
    text: 'Test',
  });
  assert.deepEqual(result, {
    classification: 'accepted',
    providerMessageId: 'gmail-message-id',
  });
  assert.equal(
    requests[0].init.headers.Authorization,
    'Bearer short-lived-access-token',
  );
});

test('Calendar free/busy returns only busy intervals and never writes events', async () => {
  const requests = [];
  const ranges = await getGoogleBusyRanges({
    env: { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'true' },
    timeMin: new Date('2026-11-27T00:00:00.000Z'),
    timeMax: new Date('2026-11-28T00:00:00.000Z'),
    calendarId: 'primary',
    tokenProvider: {
      async getAccessToken() {
        return 'calendar-access-token';
      },
    },
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return jsonResponse({
        calendars: {
          primary: {
            busy: [
              {
                start: '2026-11-27T09:00:00Z',
                end: '2026-11-27T10:30:00Z',
              },
              {
                start: '2026-11-26T23:00:00Z',
                end: '2026-11-27T01:00:00Z',
              },
            ],
          },
        },
      });
    },
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://www.googleapis.com/calendar/v3/freeBusy');
  assert.equal(requests[0].init.method, 'POST');
  assert.equal(requests[0].init.headers.Authorization, 'Bearer calendar-access-token');
  const body = JSON.parse(requests[0].init.body);
  assert.deepEqual(body.items, [{ id: 'primary' }]);
  assert.ok(!body.items[0].id.includes('events'));
  assert.equal(ranges.length, 2);
  assert.equal(ranges[0].start.toISOString(), '2026-11-27T00:00:00.000Z');
  assert.equal(ranges[1].end.toISOString(), '2026-11-27T10:30:00.000Z');

  await assert.rejects(
    () =>
      getGoogleBusyRanges({
        env: baseEnv(),
        timeMin: new Date('2026-11-27T00:00:00.000Z'),
        timeMax: new Date('2026-11-28T00:00:00.000Z'),
        tokenProvider: {
          async getAccessToken() {
            return 'calendar-access-token';
          },
        },
        fetchImpl: async () => jsonResponse({}),
      }),
    /google_integration_not_ready/,
  );
});

test('Calendar errors use specific classifications and fail closed', async () => {
  assert.equal(classifyCalendarHttpStatus(403, 'forbidden').code, 'calendar_permission_denied');
  assert.equal(classifyCalendarHttpStatus(429, 'rateLimitExceeded').code, 'calendar_rate_limited');
  assert.equal(classifyCalendarHttpStatus(503, 'backendError').code, 'calendar_backend_error');

  const env = { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'true' };
  const input = {
    env,
    timeMin: new Date('2026-11-27T00:00:00.000Z'),
    timeMax: new Date('2026-11-28T00:00:00.000Z'),
    tokenProvider: {
      async getAccessToken() {
        return 'calendar-access-token';
      },
    },
  };

  await assert.rejects(
    () =>
      getGoogleBusyRanges({
        ...input,
        fetchImpl: async () =>
          jsonResponse(
            {
              error: {
                errors: [{ reason: 'forbidden' }],
                message: 'private provider detail',
              },
            },
            403,
          ),
      }),
    /calendar_permission_denied/,
  );

  await assert.rejects(
    () =>
      getGoogleBusyRanges({
        ...input,
        fetchImpl: async () =>
          jsonResponse(
            { error: { errors: [{ reason: 'rateLimitExceeded' }] } },
            429,
          ),
      }),
    /calendar_rate_limited/,
  );
});

test('malformed Calendar busy intervals are rejected', async () => {
  const env = { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'true' };
  const input = {
    env,
    timeMin: new Date('2026-11-27T00:00:00.000Z'),
    timeMax: new Date('2026-11-28T00:00:00.000Z'),
    tokenProvider: {
      async getAccessToken() {
        return 'calendar-access-token';
      },
    },
  };

  for (const busy of [
    [{ start: 'not-a-date', end: '2026-11-27T10:00:00Z' }],
    [{ start: 12, end: '2026-11-27T10:00:00Z' }],
    [{ start: '2026-11-27T10:00:00Z', end: '2026-11-27T09:00:00Z' }],
  ]) {
    await assert.rejects(
      () =>
        getGoogleBusyRanges({
          ...input,
          fetchImpl: async () =>
            jsonResponse({ calendars: { primary: { busy } } }),
        }),
      /free_busy_interval_invalid/,
    );
  }
});

test('authorized availability excludes Google busy ranges and fails closed', async () => {
  const config = {
    ...consultationConfig,
    workingDays: [0, 1, 2, 3, 4, 5, 6],
    appointmentStartLocal: '00:00',
    appointmentEndLocal: '23:59',
    slotIntervalMinutes: 30,
    minLeadMinutes: 0,
    bookingHorizonDays: 1,
  };
  const now = new Date('2026-11-27T00:00:00.000Z');
  const busy = [
    { start: new Date('2026-11-27T09:00:00.000Z'), end: new Date('2026-11-27T10:00:00.000Z') },
  ];

  const result = await getAuthorizedAvailabilityWithGoogleBusy({
    env: { ...baseEnv(), GOOGLE_INTEGRATION_READY: 'true' },
    config,
    now,
    existingRanges: [],
    busyProvider: async () => busy,
  });

  assert.equal(result.status, 'available');
  if (result.status !== 'available') return;
  assert.ok(result.slots.length > 0);
  assert.equal(
    result.slots.some((slot) =>
      rangesOverlap(
        { start: new Date(slot.startUtcISO), end: new Date(slot.endUtcISO) },
        busy[0],
      ),
    ),
    false,
  );

  const unavailable = await getAuthorizedAvailabilityWithGoogleBusy({
    env: baseEnv(),
    config,
    now,
    busyProvider: async () => {
      throw new Error('should not be called');
    },
  });
  assert.equal(unavailable.status, 'unavailable');
  assert.deepEqual(unavailable.slots, []);
});

test('Google OAuth routes are local-only and keep credentials server-only', async () => {
  const startRoute = await readFile(
    path.join(projectRoot, 'src/app/api/google/oauth/start/route.ts'),
    'utf8',
  );
  const callbackRoute = await readFile(
    path.join(projectRoot, 'src/app/api/google/oauth/callback/route.ts'),
    'utf8',
  );
  const envExample = await readFile(
    path.join(projectRoot, '.env.example'),
    'utf8',
  );
  const gitignore = await readFile(
    path.join(projectRoot, '.gitignore'),
    'utf8',
  );

  assert.match(startRoute, /isGoogleOAuthBootstrapRequestAllowed/);
  assert.match(startRoute, /buildGoogleAuthorizationUrl/);
  assert.match(callbackRoute, /isGoogleOAuthBootstrapRequestAllowed/);
  assert.match(callbackRoute, /verifyGoogleOAuthState/);
  assert.match(callbackRoute, /fetchGoogleOwnerIdentity/);
  assert.match(callbackRoute, /writeGoogleTokenSet/);
  assert.match(envExample, /GOOGLE_ALLOWED_OWNER_EMAIL=talkreachmedia@gmail.com/);
  assert.match(envExample, /GOOGLE_OAUTH_BOOTSTRAP_ENABLED=false/);
  assert.match(gitignore, /\.local-credentials\//);
  for (const source of [startRoute, callbackRoute]) {
    assert.ok(!source.includes('NEXT_PUBLIC_'));
    assert.ok(!source.includes('console.log'));
    assert.ok(!source.includes('calendar.events'));
    assert.ok(!source.includes('gmail.readonly'));
  }
});
