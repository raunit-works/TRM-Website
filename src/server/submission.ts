import 'server-only';

import type { Json } from '../types/database.ts';
import type { ValidationIssue } from '../lib/validation.ts';
import {
  validateConsultationRequest,
  validateEnquirySubmission,
} from '../lib/validation.ts';
import { consultationConfig } from '../lib/consultation-config.ts';
import {
  isEnquirySubmissionAuthorized,
  isPublicBookingAuthorized,
} from '../lib/feature-flags.ts';
import type {
  BookingConfiguration,
  ValidatedConsultationRequestInput,
} from '../types/consultation.ts';
import type { TimeRange } from '../lib/availability.ts';
import { createSupabaseServiceClient } from './supabase.ts';
import { fingerprintPayload } from './idempotency.ts';
import {
  MAX_SUBMISSION_BODY_CHARS,
  isAllowedOrigin,
  isBodyWithinLimit,
  isHoneypotEmpty,
  type OriginCheckInput,
  type RateLimiter,
} from './abuse-protection.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.ts';
import { TALKREACH_SCHEMA } from '../types/database.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

export type SubmissionUnavailableReason =
  | 'feature_disabled'
  | 'booking_disabled'
  | 'missing_configuration'
  | 'body_too_large'
  | 'invalid_origin'
  | 'rate_limited'
  | 'spam_rejected'
  | 'slot_unavailable'
  | 'database_unavailable'
  | 'payload_mismatch';

export type SubmissionResult =
  | {
      status: 'accepted' | 'duplicate';
      enquiryReference: string;
      consultationReference?: string;
      pendingOwnerApproval: true;
    }
  | { status: 'validation_error'; issues: readonly ValidationIssue[] }
  | { status: 'unavailable'; reason: SubmissionUnavailableReason }
  | { status: 'unexpected_failure' };

export type SubmissionContext = {
  env?: Record<string, string | undefined>;
  now?: Date;
  client?: TalkreachClient;
  rateLimiter?: RateLimiter;
  rateLimitKey?: string;
  durableRateLimitReady?: boolean;
  rawBodyLength?: number;
  originCheck?: OriginCheckInput;
  config?: BookingConfiguration;
  existingRanges?: readonly TimeRange[];
};

export type PersistencePayload = {
  submissionId: string;
  idempotencyKey: string;
  payloadFingerprint: string;
  enquiryType: 'general' | 'consultation';
  fullName: string;
  professionalRole: string;
  email: string;
  phone: string;
  clinicName: string | null;
  city: string | null;
  socialProfileUrl: string | null;
  requirements: string;
  serviceIds: string[];
  source: string;
  clientTimezone?: string;
  requestedStartUtcISO?: string;
  requestedEndUtcISO?: string;
  requestedOccupiedUntilUtcISO?: string;
  requestedOwnerLocalDate?: string;
  requestedOwnerLocalTime?: string;
  requestedClientLocalDate?: string;
  requestedClientLocalTime?: string;
  durationMinutes?: number;
  bufferMinutes?: number;
};

export type PersistenceResult =
  | {
      status: 'persisted' | 'duplicate';
      enquiryReference: string;
      consultationReference?: string;
    }
  | { status: 'unavailable'; reason: SubmissionUnavailableReason }
  | { status: 'unexpected_failure' };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function reasonFromRpcError(
  code: string | undefined,
  message: string | undefined,
): SubmissionUnavailableReason | 'unexpected_failure' {
  if (code === '23P01') return 'slot_unavailable';
  if (code === '22023' && /idempotency payload mismatch/i.test(message ?? '')) {
    return 'payload_mismatch';
  }
  if (code === '42501') return 'feature_disabled';
  if (
    code === 'PGRST202' ||
    code === '42883' ||
    code === '42P01' ||
    code === 'PGRST106' ||
    code === 'PGRST205'
  ) {
    return 'database_unavailable';
  }
  if (code === '23505') return 'payload_mismatch';
  return 'unexpected_failure';
}

export async function persistEnquiryAtomically(
  client: TalkreachClient,
  payload: PersistencePayload,
): Promise<PersistenceResult> {
  try {
    const { data, error } = await client.rpc('submit_enquiry', {
      p_payload: payload as unknown as Json,
    });

    if (error) {
      const reason = reasonFromRpcError(error.code, error.message);
      if (reason === 'unexpected_failure') return { status: 'unexpected_failure' };
      return { status: 'unavailable', reason };
    }

    const result = asRecord(data);
    const enquiryReference = result?.enquiryReference;
    if (!result || typeof enquiryReference !== 'string') {
      return { status: 'unexpected_failure' };
    }

    const duplicate = result.duplicate === true;
    const consultationReference =
      typeof result.consultationReference === 'string'
        ? result.consultationReference
        : undefined;

    return {
      status: duplicate ? 'duplicate' : 'persisted',
      enquiryReference,
      ...(consultationReference ? { consultationReference } : {}),
    };
  } catch {
    return { status: 'unavailable', reason: 'database_unavailable' };
  }
}

function buildPersistencePayload(input: {
  submissionId: string;
  validated: ReturnType<typeof validateEnquirySubmission>;
  consultation?: ValidatedConsultationRequestInput;
  config: BookingConfiguration;
}): PersistencePayload | null {
  if (!input.validated.success) return null;
  const data = input.validated.data;

  const base: PersistencePayload = {
    submissionId: input.submissionId,
    idempotencyKey: `enq_${input.submissionId}`,
    payloadFingerprint: fingerprintPayload(data),
    enquiryType: data.enquiryType,
    fullName: data.fullName,
    professionalRole: data.professionalRole,
    email: data.email,
    phone: data.phone,
    clinicName: toNullableString(data.clinicName),
    city: toNullableString(data.city),
    socialProfileUrl: toNullableString(data.socialProfileUrl),
    requirements: data.requirements,
    serviceIds: [...data.serviceIds],
    source: data.source,
  };

  if (data.enquiryType === 'general' || !input.consultation) return base;

  const slot = input.consultation;
  return {
    ...base,
    clientTimezone: slot.clientTimezone,
    requestedStartUtcISO: slot.requestedStartUtcISO,
    requestedEndUtcISO: slot.requestedEndUtcISO,
    requestedOccupiedUntilUtcISO: slot.requestedOccupiedUntilUtcISO,
    requestedOwnerLocalDate: slot.requestedOwnerLocalDate,
    requestedOwnerLocalTime: slot.requestedOwnerLocalTime,
    requestedClientLocalDate: slot.requestedClientLocalDate,
    requestedClientLocalTime: slot.requestedClientLocalTime,
    durationMinutes: input.config.durationMinutes,
    bufferMinutes: input.config.bufferMinutes,
  };
}

export async function submitEnquiry(
  input: unknown,
  context: SubmissionContext = {},
): Promise<SubmissionResult> {
  const env = context.env ?? (process.env as Record<string, string | undefined>);
  const now = context.now ?? new Date();

  const withinBodyLimit =
    context.rawBodyLength === undefined
      ? isBodyWithinLimit(input)
      : context.rawBodyLength <= MAX_SUBMISSION_BODY_CHARS;
  if (!withinBodyLimit) {
    return { status: 'unavailable', reason: 'body_too_large' };
  }

  if (!isEnquirySubmissionAuthorized(env, {
    controlledServerPathConfigured: context.durableRateLimitReady === true,
  })) {
    return { status: 'unavailable', reason: 'feature_disabled' };
  }

  if (context.originCheck && !isAllowedOrigin(context.originCheck)) {
    return { status: 'unavailable', reason: 'invalid_origin' };
  }

  const body = asRecord(input);
  if (!body) {
    return { status: 'validation_error', issues: [{ path: 'root', message: 'Invalid submission.' }] };
  }

  if (!isHoneypotEmpty(body.honeypot)) {
    return { status: 'unavailable', reason: 'spam_rejected' };
  }

  const submissionId = body.submissionId;
  if (typeof submissionId !== 'string' || !UUID_PATTERN.test(submissionId)) {
    return {
      status: 'validation_error',
      issues: [{ path: 'submissionId', message: 'Invalid submission identifier.' }],
    };
  }

  const rateLimitKey = context.rateLimitKey ?? submissionId;
  if (context.rateLimiter && !context.rateLimiter.consume(rateLimitKey, now.getTime())) {
    return { status: 'unavailable', reason: 'rate_limited' };
  }

  const requestPayload = { ...body };
  delete requestPayload.submissionId;
  delete requestPayload.honeypot;

  const validated = validateEnquirySubmission(requestPayload);
  if (!validated.success) return { status: 'validation_error', issues: validated.issues };

  const config = context.config ?? consultationConfig;
  let consultationData: ValidatedConsultationRequestInput | undefined;

  if (validated.data.enquiryType === 'consultation') {
    if (
      !isPublicBookingAuthorized(env, config, { futureIntegrationsConfigured: false })
    ) {
      return { status: 'unavailable', reason: 'booking_disabled' };
    }

    const slotValidation = validateConsultationRequest(requestPayload, now, {
      config,
      existingRanges: context.existingRanges,
    });
    if (!slotValidation.success) {
      return { status: 'unavailable', reason: 'slot_unavailable' };
    }
    consultationData = slotValidation.data;
  }

  const persistencePayload = buildPersistencePayload({
    submissionId,
    validated,
    consultation: consultationData,
    config,
  });
  if (!persistencePayload) {
    return { status: 'validation_error', issues: [{ path: 'root', message: 'Invalid submission.' }] };
  }

  let client = context.client;
  if (!client) {
    try {
      client = createSupabaseServiceClient(env);
    } catch {
      return { status: 'unavailable', reason: 'missing_configuration' };
    }
  }

  const persistence = await persistEnquiryAtomically(client, persistencePayload);
  if (persistence.status === 'unexpected_failure') {
    return { status: 'unexpected_failure' };
  }
  if (persistence.status === 'unavailable') {
    return { status: 'unavailable', reason: persistence.reason };
  }

  return {
    status: persistence.status === 'duplicate' ? 'duplicate' : 'accepted',
    enquiryReference: persistence.enquiryReference,
    ...(persistence.consultationReference
      ? { consultationReference: persistence.consultationReference }
      : {}),
    pendingOwnerApproval: true,
  };
}
