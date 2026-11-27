import { NextResponse } from 'next/server';
import {
  GOOGLE_OAUTH_ENV_KEYS,
  getGoogleOAuthConfig,
  isGoogleOAuthBootstrapRequestAllowed,
} from '../../../../../server/google/oauth-config.ts';
import { buildGoogleAuthorizationUrl } from '../../../../../server/google/oauth-client.ts';
import {
  buildOAuthCookie,
  createGoogleOAuthState,
  OAUTH_COOKIE_NAMES,
} from '../../../../../server/google/oauth-state.ts';

export const runtime = 'nodejs' as const;
export const dynamic = 'force-dynamic' as const;

export function GET(request: Request): NextResponse {
  const env = process.env as Record<string, string | undefined>;

  if (!isGoogleOAuthBootstrapRequestAllowed(env, request.url)) {
    return new NextResponse('Not found', { status: 404 });
  }

  let authorizationUrl: string;
  let oauthState;
  try {
    const config = getGoogleOAuthConfig(env);
    oauthState = createGoogleOAuthState(config.stateSecret);
    authorizationUrl = buildGoogleAuthorizationUrl({
      config,
      state: oauthState.state,
      codeChallenge: oauthState.codeChallenge,
    });
  } catch {
    return new NextResponse('Google OAuth is not configured', { status: 400 });
  }

  const response = NextResponse.redirect(authorizationUrl, { status: 302 });
  response.headers.set('Cache-Control', 'no-store');
  const secure = new URL(env[GOOGLE_OAUTH_ENV_KEYS.redirectUri] ?? '').protocol === 'https:';
  response.headers.append(
    'Set-Cookie',
    buildOAuthCookie(
      OAUTH_COOKIE_NAMES.state,
      oauthState.stateCookieValue,
      oauthState.maxAge,
      secure,
    ),
  );
  response.headers.append(
    'Set-Cookie',
    buildOAuthCookie(
      OAUTH_COOKIE_NAMES.verifier,
      oauthState.verifierCookieValue,
      oauthState.maxAge,
      secure,
    ),
  );
  return response;
}
