import 'server-only';

export type GoogleCalendarFailureClass = 'retryable' | 'permanent' | 'ambiguous';

export type GoogleCalendarFailure = {
  classification: GoogleCalendarFailureClass;
  code: string;
  retryable: boolean;
};

const SANITISED_REASONS = new Set([
  'authError',
  'backendError',
  'forbidden',
  'invalid',
  'notFound',
  'rateLimitExceeded',
  'required',
  'userRateLimitExceeded',
]);

export function sanitiseGoogleCalendarReason(reason: unknown): string {
  return typeof reason === 'string' && SANITISED_REASONS.has(reason)
    ? reason
    : 'provider_error';
}

export function classifyCalendarHttpStatus(
  status: number,
  reason: unknown = 'provider_error',
): GoogleCalendarFailure {
  const code = sanitiseGoogleCalendarReason(reason);

  if (status === 400) {
    return {
      classification: 'permanent',
      code: 'calendar_request_invalid',
      retryable: false,
    };
  }

  if (status === 401 || status === 403) {
    if (
      status === 403 &&
      (code === 'rateLimitExceeded' ||
        code === 'userRateLimitExceeded' ||
        code === 'backendError')
    ) {
      return {
        classification: 'retryable',
        code: 'calendar_rate_limited',
        retryable: true,
      };
    }
    return {
      classification: 'permanent',
      code: 'calendar_permission_denied',
      retryable: false,
    };
  }

  if (status === 404) {
    return {
      classification: 'permanent',
      code: 'calendar_not_found',
      retryable: false,
    };
  }

  if (status === 408) {
    return {
      classification: 'ambiguous',
      code: 'calendar_request_timeout',
      retryable: false,
    };
  }

  if (status === 429) {
    return {
      classification: 'retryable',
      code: 'calendar_rate_limited',
      retryable: true,
    };
  }

  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return {
      classification: 'retryable',
      code: 'calendar_backend_error',
      retryable: true,
    };
  }

  return {
    classification: 'permanent',
    code: 'calendar_unexpected_response',
    retryable: false,
  };
}

export function classifyCalendarNetworkFailure(): GoogleCalendarFailure {
  return {
    classification: 'ambiguous',
    code: 'calendar_network_failure',
    retryable: false,
  };
}
