export type GmailFailureClass = 'retryable' | 'permanent' | 'ambiguous';

export type GmailSendResult =
  | { classification: 'accepted'; providerMessageId: string }
  | {
      classification: 'retryable' | 'permanent' | 'ambiguous';
      code: string;
    };

export type GmailFailure = {
  classification: GmailFailureClass;
  code: string;
  retryable: boolean;
};

const SANITISED_REASONS = new Set([
  'authError',
  'badRequest',
  'dailyLimitExceeded',
  'domainPolicy',
  'rateLimitExceeded',
  'userRateLimitExceeded',
  'backendError',
]);

export function sanitiseGmailReason(reason: unknown): string {
  return typeof reason === 'string' && SANITISED_REASONS.has(reason)
    ? reason
    : 'provider_error';
}

export function classifyGmailHttpStatus(
  status: number,
  reason: unknown = 'provider_error',
): GmailFailure {
  const code = sanitiseGmailReason(reason);

  if (status === 200) {
    return { classification: 'permanent', code: 'accepted', retryable: false };
  }

  if (status === 401 || status === 403) {
    if (
      status === 403 &&
      (code === 'rateLimitExceeded' ||
        code === 'userRateLimitExceeded' ||
        code === 'dailyLimitExceeded')
    ) {
      return { classification: 'retryable', code, retryable: true };
    }

    return { classification: 'permanent', code, retryable: false };
  }

  if (status === 400 || status === 404) {
    return { classification: 'permanent', code, retryable: false };
  }

  if (status === 408) {
    return {
      classification: 'ambiguous',
      code: 'request_timeout',
      retryable: false,
    };
  }

  if (status === 429) {
    return { classification: 'retryable', code: 'rate_limited', retryable: true };
  }

  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return { classification: 'retryable', code: 'provider_server_error', retryable: true };
  }

  return { classification: 'permanent', code: 'unsupported_response', retryable: false };
}

export function classifyGmailNetworkFailure(
  reason: 'timeout' | 'connection' | 'abort',
): GmailFailure {
  return {
    classification: 'ambiguous',
    code: `network_${reason}`,
    retryable: false,
  };
}

export function nextRetryDelaySeconds(
  attempt: number,
  random: () => number = Math.random,
  maxAttempts = 5,
): number | null {
  if (!Number.isInteger(attempt) || attempt < 0 || attempt >= maxAttempts) {
    return null;
  }

  const exponential = Math.min(2 ** Math.max(0, attempt), 32);
  const jitter = 1 + Math.min(Math.max(random(), 0), 0.25);
  return Math.max(1, Math.round(exponential * jitter));
}

export function shouldRetryGmailFailure(
  failure: GmailFailure,
  attempt: number,
  maxAttempts = 5,
): boolean {
  return (
    failure.classification === 'retryable' && nextRetryDelaySeconds(attempt, () => 0, maxAttempts) !== null
  );
}
