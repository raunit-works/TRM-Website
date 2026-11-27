import 'server-only';

export const AUTHORIZED_OWNER_EMAIL = 'talkreachmedia@gmail.com';
export const OWNER_SESSION_SECRET_KEY = 'OWNER_SESSION_SECRET';

export type OwnerSecurityStatus = {
  configured: boolean;
  ownerEmailExact: boolean;
  sessionSecretConfigured: boolean;
  missing: string[];
};

export function getOwnerSecurityStatus(
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
): OwnerSecurityStatus {
  const ownerEmailExact = env.OWNER_EMAIL === AUTHORIZED_OWNER_EMAIL;
  const secret = env[OWNER_SESSION_SECRET_KEY];
  const sessionSecretConfigured = Boolean(secret && secret.length >= 44);
  const missing: string[] = [];

  if (!ownerEmailExact) missing.push('OWNER_EMAIL');
  if (!sessionSecretConfigured) missing.push(OWNER_SESSION_SECRET_KEY);

  return {
    configured: ownerEmailExact && sessionSecretConfigured,
    ownerEmailExact,
    sessionSecretConfigured,
    missing,
  };
}

export function assertOwnerSecurityConfigured(
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
): void {
  const status = getOwnerSecurityStatus(env);
  if (!status.configured) {
    throw new Error('owner_security_not_configured');
  }
}
