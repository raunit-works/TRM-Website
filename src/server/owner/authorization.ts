import 'server-only';
import { headers } from 'next/headers';
import { createOwnerCsrfToken, verifyOwnerCsrfToken } from './session-security.ts';

export class OwnerAuthorizationError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(`owner_authorization_failed:${code}`);
    this.name = 'OwnerAuthorizationError';
    this.code = code;
  }
}

export function ownerCsrfToken(accessToken: string): string {
  return createOwnerCsrfToken(accessToken);
}

export async function assertOwnerMutationOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const fetchSite = requestHeaders.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    throw new OwnerAuthorizationError("cross_site_request");
  }

  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("host");
  if (!origin) return;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new OwnerAuthorizationError("invalid_origin");
    }
    if (!host || parsed.host.toLowerCase() !== host.toLowerCase()) {
      throw new OwnerAuthorizationError("origin_mismatch");
    }
  } catch (error) {
    if (error instanceof OwnerAuthorizationError) throw error;
    throw new OwnerAuthorizationError("invalid_origin");
  }
}

export async function assertOwnerMutationRequest(
  formData: FormData,
  accessToken: string | readonly string[],
): Promise<void> {
  await assertOwnerMutationOrigin();

  if (!verifyOwnerCsrfToken(accessToken, formData.get('csrf'))) {
    throw new OwnerAuthorizationError('invalid_csrf');
  }
}
