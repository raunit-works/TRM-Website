import { consultationConfig } from './consultation-config.ts';
import { assertSafeEmail } from './email-security.ts';
import {
  NOTIFICATION_EVENT_OPERATION_MAP,
  type NotificationEventKind,
  type NotificationJob,
  type NotificationTemplateKey,
  type PersistedConsultationNotificationFields,
  type PersistedEnquiryNotificationFields,
} from './notification-events.ts';

export type PersistedEnquiryForNotifications =
  PersistedEnquiryNotificationFields & {
    id: string;
    idempotencyKey: string;
  };

export type PersistedConsultationForNotifications =
  PersistedConsultationNotificationFields & {
    id: string;
  };

export type NotificationOutboxConfig = {
  ownerEmail: string;
};

function idempotencySuffix(idempotencyKey: string): string {
  if (!/^enq_[A-Za-z0-9._-]+$/.test(idempotencyKey)) {
    throw new Error('notification_outbox_invalid_idempotency_key');
  }
  return idempotencyKey.slice(4);
}

function makeJob(
  eventKind: NotificationEventKind,
  templateKey: NotificationTemplateKey,
  recipientEmail: string,
  idempotencyKey: string,
  enquiryId: string,
  consultationId: string | null,
): NotificationJob {
  return {
    eventKind,
    operationType: NOTIFICATION_EVENT_OPERATION_MAP[eventKind],
    templateKey,
    recipientEmail: assertSafeEmail(recipientEmail, 'recipient'),
    idempotencyKey,
    enquiryId,
    consultationId,
  };
}

export function buildSubmissionNotificationJobs(
  enquiry: PersistedEnquiryForNotifications,
  consultation: PersistedConsultationForNotifications | null,
  config: NotificationOutboxConfig = { ownerEmail: consultationConfig.ownerEmail },
): NotificationJob[] {
  const ownerEmail = assertSafeEmail(config.ownerEmail, 'owner_email');
  const clientEmail = assertSafeEmail(enquiry.email, 'client_email');
  const suffix = idempotencySuffix(enquiry.idempotencyKey);

  if (enquiry.enquiryType === 'general') {
    if (consultation) {
      throw new Error('notification_outbox_unexpected_consultation');
    }

    return [
      makeJob(
        'owner_general_enquiry',
        'owner-general-enquiry',
        ownerEmail,
        `notification_owner_general_${suffix}`,
        enquiry.id,
        null,
      ),
      makeJob(
        'client_general_acknowledgement',
        'client-general-acknowledgement',
        clientEmail,
        `notification_client_general_${suffix}`,
        enquiry.id,
        null,
      ),
    ];
  }

  if (!consultation) {
    throw new Error('notification_outbox_missing_consultation');
  }

  if (consultation.publicReference !== enquiry.publicReference) {
    throw new Error('notification_outbox_reference_mismatch');
  }

  return [
    makeJob(
      'owner_consultation_request',
      'owner-consultation-request',
      ownerEmail,
      `notification_owner_consultation_${suffix}`,
      enquiry.id,
      consultation.id,
    ),
    makeJob(
      'client_consultation_acknowledgement',
      'client-consultation-acknowledgement',
      clientEmail,
      `notification_client_consultation_${suffix}`,
      enquiry.id,
      consultation.id,
    ),
  ];
}

export function buildConfirmationNotificationJob(
  enquiry: PersistedEnquiryForNotifications,
  consultation: PersistedConsultationForNotifications,
): NotificationJob {
  if (consultation.businessStatus !== 'confirmed') {
    throw new Error('notification_outbox_consultation_not_confirmed');
  }
  if (enquiry.enquiryType !== 'consultation') {
    throw new Error('notification_outbox_confirmation_wrong_enquiry_type');
  }
  if (enquiry.publicReference !== consultation.publicReference) {
    throw new Error('notification_outbox_reference_mismatch');
  }
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(consultation.publicReference)) {
    throw new Error('notification_outbox_invalid_confirmation_reference');
  }

  return makeJob(
    'client_confirmed_consultation',
    'client-confirmed-consultation',
    enquiry.email,
    `notification_client_confirmed_${consultation.publicReference.toLowerCase()}`,
    enquiry.id,
    consultation.id,
  );
}

export function assertUniqueNotificationJobs(jobs: readonly NotificationJob[]): void {
  const keys = new Set<string>();

  for (const job of jobs) {
    if (keys.has(job.idempotencyKey)) {
      throw new Error('notification_outbox_duplicate_key');
    }
    keys.add(job.idempotencyKey);
  }
}
