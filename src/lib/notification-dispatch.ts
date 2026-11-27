import { assertSafeEmail, assertSafeHeaderValue } from './email-security.ts';
import {
  nextRetryDelaySeconds,
  type GmailSendResult,
} from './gmail-error-policy.ts';
import { isNotificationDispatchAuthorized } from './notification-gates.ts';
import type { NotificationJob, RenderedEmail } from './notification-events.ts';
import type { OperationStatus } from '../types/consultation.ts';

export class NotificationDispatchError extends Error {
  constructor(code: string) {
    super(`notification_dispatch_failed:${code}`);
    this.name = 'NotificationDispatchError';
  }
}

export type PreparedNotificationMessage = {
  job: NotificationJob;
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

export function assertNotificationDispatchAllowed(
  env: Record<string, string | undefined> = process.env as Record<
    string,
    string | undefined
  >,
): void {
  if (!isNotificationDispatchAuthorized(env)) {
    throw new NotificationDispatchError('dispatch_not_authorized');
  }
}

export function prepareNotificationMessage(
  job: NotificationJob,
  rendered: RenderedEmail,
  senderEmail: string,
): PreparedNotificationMessage {
  return {
    job,
    from: assertSafeEmail(senderEmail, 'sender'),
    to: assertSafeEmail(job.recipientEmail, 'recipient'),
    subject: assertSafeHeaderValue(rendered.subject, 'subject'),
    html: rendered.html,
    text: rendered.text,
  };
}

export type DeliveryStateUpdate = {
  status: 'succeeded' | 'pending' | 'failed' | 'ambiguous';
  nextRetryDelaySeconds: number | null;
  providerMessageId: string | null;
  sanitisedErrorCode: string | null;
};

export type NotificationLease = {
  deliveryId: string;
  claimToken: string;
  workerId: string;
  attemptCount: number;
};

export type NotificationCompletionCommand = {
  p_delivery_id: string;
  p_status: OperationStatus;
  p_claim_token: string;
  p_provider_message_id: string | null;
  p_sanitised_error_code: string | null;
  p_retry_delay_seconds: number | null;
  p_worker_id: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function buildNotificationCompletionCommand(
  lease: NotificationLease,
  update: DeliveryStateUpdate,
): NotificationCompletionCommand {
  if (!UUID_PATTERN.test(lease.claimToken)) {
    throw new NotificationDispatchError('invalid_claim_token');
  }
  if (!UUID_PATTERN.test(lease.deliveryId)) {
    throw new NotificationDispatchError('invalid_delivery_id');
  }
  if (!lease.workerId.trim()) {
    throw new NotificationDispatchError('invalid_worker_id');
  }

  return {
    p_delivery_id: lease.deliveryId,
    p_status: update.status,
    p_claim_token: lease.claimToken,
    p_provider_message_id: update.providerMessageId,
    p_sanitised_error_code: update.sanitisedErrorCode,
    p_retry_delay_seconds: update.nextRetryDelaySeconds,
    p_worker_id: lease.workerId,
  };
}

export function mapGmailResultToDeliveryState(
  result: GmailSendResult,
  attempt: number,
  maxAttempts = 5,
): DeliveryStateUpdate {
  if (result.classification === 'accepted') {
    return {
      status: 'succeeded',
      nextRetryDelaySeconds: null,
      providerMessageId: result.providerMessageId,
      sanitisedErrorCode: null,
    };
  }

  if (result.classification === 'ambiguous') {
    return {
      status: 'ambiguous',
      nextRetryDelaySeconds: null,
      providerMessageId: null,
      sanitisedErrorCode: result.code,
    };
  }

  if (result.classification === 'permanent') {
    return {
      status: 'failed',
      nextRetryDelaySeconds: null,
      providerMessageId: null,
      sanitisedErrorCode: result.code,
    };
  }

  const delay = nextRetryDelaySeconds(attempt, () => 0.5, maxAttempts);
  return {
    status: delay === null ? 'failed' : 'pending',
    nextRetryDelaySeconds: delay,
    providerMessageId: null,
    sanitisedErrorCode: result.code,
  };
}
