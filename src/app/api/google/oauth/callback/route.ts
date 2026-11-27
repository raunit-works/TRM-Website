import { NextResponse } from 'next/server';
import {
  getGoogleAllowedOwnerEmail,
  getGoogleOAuthConfig,
  isGoogleOAuthBootstrapRequestAllowed,
} from '../../../../../server/google/oauth-config.ts';
import {
  exchangeGoogleAuthorizationCode,
  fetchGoogleOwnerIdentity,
} from '../../../../../server/google/oauth-client.ts';
import {
  buildOAuthCookieDeletion,
  OAUTH_COOKIE_NAMES,
  parseOAuthCookie,
  verifyGoogleOAuthState,
} from '../../../../../server/google/oauth-state.ts';
import { writeGoogleTokenSet } from '../../../../../server/google/token-store.ts';

export const runtime = 'nodejs' as const;
export const dynamic = 'force-dynamic' as const;

function unauthorized(message: string, secure: boolean): NextResponse {
  const response = new NextResponse(message, {
    status: 400,
    headers: { 'Cache-Control': 'no-store' },
  });
  response.headers.append(
    'Set-Cookie',
    buildOAuthCookieDeletion(OAUTH_COOKIE_NAMES.state, secure),
  );
  response.headers.append(
    'Set-Cookie',
    buildOAuthCookieDeletion(OAUTH_COOKIE_NAMES.verifier, secure),
  );
  return response;
}

export async function GET(request: Request): Promise<NextResponse> {
  const env = process.env as Record<string, string | undefined>;

  if (!isGoogleOAuthBootstrapRequestAllowed(env, request.url)) {
    return new NextResponse('Not found', { status: 404 });
  }

  let secure = false;
  try {
    const config = getGoogleOAuthConfig(env);
    secure = new URL(config.redirectUri).protocol === 'https:';

    const url = new URL(request.url);
    if (url.searchParams.has('error')) {
      return unauthorized('Google authorization was declined', secure);
    }

    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state) {
      return unauthorized('Invalid Google authorization response', secure);
    }

    const cookieHeader = request.headers.get('cookie');
    const verified = verifyGoogleOAuthState({
      secret: config.stateSecret,
      state,
      stateCookie: parseOAuthCookie(
        cookieHeader,
        OAUTH_COOKIE_NAMES.state,
      ),
      verifierCookie: parseOAuthCookie(
        cookieHeader,
        OAUTH_COOKIE_NAMES.verifier,
      ),
    });

    const tokens = await exchangeGoogleAuthorizationCode({
      config,
      code,
      codeVerifier: verified.codeVerifier,
    });
    const identity = await fetchGoogleOwnerIdentity({
      accessToken: tokens.accessToken,
      expectedEmail: getGoogleAllowedOwnerEmail(env),
    });

    await writeGoogleTokenSet(env, {
      ...tokens,
      ownerEmail: identity.email,
    });

    const response = new NextResponse(
      'Google owner authorization completed locally. You can close this window.',
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'Content-Type': 'text/plain; charset=utf-8',
        },
      },
    );
    response.headers.append(
      'Set-Cookie',
      buildOAuthCookieDeletion(OAUTH_COOKIE_NAMES.state, secure),
    );
    response.headers.append(
      'Set-Cookie',
      buildOAuthCookieDeletion(OAUTH_COOKIE_NAMES.verifier, secure),
    );
    return response;
  } catch {
    return unauthorized('Google authorization could not be completed', secure);
  }
}
