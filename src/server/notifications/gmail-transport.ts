import 'server-only';
import {
  buildMimeMessage,
  assertSafeEmail,
  assertSafeHeaderValue,
} from '../../lib/email-security.ts';
import {
  classifyGmailHttpStatus,
  classifyGmailNetworkFailure,
  sanitiseGmailReason,
  type GmailSendResult,
} from '../../lib/gmail-error-policy.ts';
import type { GoogleAccessTokenProvider } from '../google/token-provider.ts';

export const GMAIL_SEND_SCOPE =
  'https://www.googleapis.com/auth/gmail.send' as const;
export const GMAIL_API_ENDPOINT =
  'https://gmail.googleapis.com/gmail/v1/users/me/messages/send' as const;

export type GmailTransportMessage = {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

export interface GmailTransport {
  send(message: GmailTransportMessage): Promise<GmailSendResult>;
}

export type GmailHttpTransportOptions = {
  accessToken: string;
  fetchImpl?: typeof globalThis.fetch;
  timeoutMs?: number;
};

export type GoogleGmailTransportOptions = {
  tokenProvider: Pick<GoogleAccessTokenProvider, 'getAccessToken'>;
  fetchImpl?: typeof globalThis.fetch;
  timeoutMs?: number;
};

function extractReason(body: unknown): string {
  if (!body || typeof body !== 'object') return 'provider_error';
  const error = (body as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return 'provider_error';
  const errors = (error as { errors?: unknown }).errors;
  if (!Array.isArray(errors) || errors.length === 0) return 'provider_error';
  const first = errors[0];
  if (!first || typeof first !== 'object') return 'provider_error';
  return sanitiseGmailReason((first as { reason?: unknown }).reason);
}

function extractProviderMessageId(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const id = (body as { id?: unknown }).id;
  return typeof id === 'string' && id.length > 0 && id.length <= 200 ? id : null;
}

export function createGmailHttpTransport(
  options: GmailHttpTransportOptions,
): GmailTransport {
  const accessToken = options.accessToken.trim();
  if (!accessToken || /[\r\n\u0000-\u001f\u007f]/.test(accessToken)) {
    throw new Error('gmail_transport_missing_credentials');
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 15000;

  return {
    async send(message: GmailTransportMessage): Promise<GmailSendResult> {
      const from = assertSafeEmail(message.from, 'from');
      const to = assertSafeEmail(message.to, 'to');
      const subject = assertSafeHeaderValue(message.subject, 'subject');
      const mime = buildMimeMessage({
        from,
        to,
        subject,
        html: message.html,
        text: message.text,
      });
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetchImpl(GMAIL_API_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json; charset=UTF-8',
            Accept: 'application/json',
          },
          body: JSON.stringify({ raw: mime.raw }),
          signal: controller.signal,
          cache: 'no-store',
          redirect: 'error',
        });

        let body: unknown = null;
        try {
          body = await response.json();
        } catch {
          body = null;
        }

        if (response.status === 200) {
          const providerMessageId = extractProviderMessageId(body);
          if (!providerMessageId) {
            return { classification: 'ambiguous', code: 'missing_provider_id' };
          }
          return { classification: 'accepted', providerMessageId };
        }

        const failure = classifyGmailHttpStatus(response.status, extractReason(body));
        if (failure.classification === 'permanent' && failure.code === 'accepted') {
          return { classification: 'ambiguous', code: 'unexpected_success_response' };
        }

        return {
          classification: failure.classification,
          code: failure.code,
        };
      } catch (error) {
        const aborted =
          error instanceof Error && error.name === 'AbortError';
        return classifyGmailNetworkFailure(aborted ? 'timeout' : 'connection');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export function createGoogleGmailTransport(
  options: GoogleGmailTransportOptions,
): GmailTransport {
  return {
    async send(message: GmailTransportMessage): Promise<GmailSendResult> {
      const accessToken = await options.tokenProvider.getAccessToken();
      return createGmailHttpTransport({
        accessToken,
        fetchImpl: options.fetchImpl,
        timeoutMs: options.timeoutMs,
      }).send(message);
    },
  };
}
