import { isEnquirySubmissionEnabled } from './feature-flags.ts';
import { isSafeEmail } from './email-security.ts';

export type NotificationEnvironment = Record<string, string | undefined>;

export type NotificationGmailReadiness = {
  dispatchFlagEnabled: boolean;
  senderConfigured: boolean;
  oauthClientConfigured: boolean;
  oauthStateSecretConfigured: boolean;
  refreshTokenEncryptionConfigured: boolean;
  refreshTokenConfigured: boolean;
  googleAuthorizationComplete: false;
  credentialsPresent: boolean;
  configured: boolean;
};

export const NOTIFICATION_ENV_KEYS = {
  dispatchEnabled: 'NOTIFICATION_DISPATCH_ENABLED',
  gmailSenderEmail: 'GMAIL_SENDER_EMAIL',
  googleClientId: 'GOOGLE_CLIENT_ID',
  googleClientSecret: 'GOOGLE_CLIENT_SECRET',
  googleRedirectUri: 'GOOGLE_REDIRECT_URI',
  googleOauthStateSecret: 'GOOGLE_OAUTH_STATE_SECRET',
  googleRefreshTokenEncryptionKey: 'GOOGLE_REFRESH_TOKEN_ENCRYPTION_KEY',
  googleRefreshToken: 'GOOGLE_REFRESH_TOKEN',
} as const;

export const GOOGLE_AUTHORIZATION_COMPLETE = false as const;

export function getNotificationGmailReadiness(
  env: NotificationEnvironment = process.env as NotificationEnvironment,
): NotificationGmailReadiness {
  const dispatchFlagEnabled = env[NOTIFICATION_ENV_KEYS.dispatchEnabled] === 'true';
  const senderConfigured = isSafeEmail(env[NOTIFICATION_ENV_KEYS.gmailSenderEmail] ?? '');
  const oauthClientConfigured = Boolean(
    env[NOTIFICATION_ENV_KEYS.googleClientId]?.trim() &&
      env[NOTIFICATION_ENV_KEYS.googleClientSecret]?.trim() &&
      env[NOTIFICATION_ENV_KEYS.googleRedirectUri]?.trim(),
  );
  const oauthStateSecretConfigured = Boolean(
    env[NOTIFICATION_ENV_KEYS.googleOauthStateSecret]?.trim(),
  );
  const refreshTokenEncryptionConfigured = Boolean(
    env[NOTIFICATION_ENV_KEYS.googleRefreshTokenEncryptionKey]?.trim(),
  );
  const refreshTokenConfigured = Boolean(
    env[NOTIFICATION_ENV_KEYS.googleRefreshToken]?.trim(),
  );
  const credentialsPresent =
    oauthClientConfigured &&
    oauthStateSecretConfigured &&
    refreshTokenEncryptionConfigured &&
    refreshTokenConfigured &&
    senderConfigured;

  return {
    dispatchFlagEnabled,
    senderConfigured,
    oauthClientConfigured,
    oauthStateSecretConfigured,
    refreshTokenEncryptionConfigured,
    refreshTokenConfigured,
    googleAuthorizationComplete: GOOGLE_AUTHORIZATION_COMPLETE,
    credentialsPresent,
    configured: dispatchFlagEnabled && credentialsPresent,
  };
}

export function isNotificationDispatchAuthorized(
  env: NotificationEnvironment = process.env as NotificationEnvironment,
): boolean {
  const readiness = getNotificationGmailReadiness(env);

  return (
    readiness.configured &&
    readiness.googleAuthorizationComplete &&
    isEnquirySubmissionEnabled(env)
  );
}
