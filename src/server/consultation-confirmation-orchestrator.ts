import 'server-only';
import {
  buildConfirmationCommand,
  ConsultationConfirmationError,
  newConfirmationIds,
  prepareConfirmation,
  type ConfirmationCalendarResult,
  type ConfirmationCommand,
  type ConfirmationConsultationData,
  type ConfirmationEnquiryData,
  type ConfirmationRegistrationInput,
} from './consultation-confirmation.ts';
import {
  createGoogleCalendarEventWithRetry,
  getGoogleCalendarEventState,
  reconcileGoogleMeetConference,
  GOOGLE_EVENT_ID_PATTERN,
  type GoogleCalendarEventResult,
} from './google/calendar-events.ts';
import type { GoogleAccessTokenProvider } from './google/token-provider.ts';
import { isValidMeetUrl } from '../lib/consultation-states.ts';

export type ConfirmationOperationState = {
  status: 'pending' | 'processing' | 'failed' | 'ambiguous' | 'succeeded' | 'cancelled';
  providerEventId: string | null;
  meetUrl: string | null;
};

export type ConfirmationOrchestratorDependencies = {
  assertGatesEnabled: () => Promise<void> | void;
  verifyApprovalAndReservation: (input: {
    consultationId: string;
    clientEventId: string;
    providerEventId: string;
    expectedVersion: number;
    actorOwnerId: string;
  }) => Promise<void>;
  loadCalendarOperation: (clientEventId: string) => Promise<ConfirmationOperationState | null>;
  markOperationState: (input: {
    clientEventId: string;
    providerEventId: string;
    status: 'processing' | 'failed' | 'ambiguous' | 'cancelled';
    sanitisedErrorCode: string | null;
  }) => Promise<void>;
  confirm: (command: ConfirmationCommand) => Promise<{ status: 'confirmed' | 'duplicate' }>;
};

export type ConfirmationOrchestrationInput = ConfirmationRegistrationInput & {
  fetchImpl?: typeof globalThis.fetch;
  tokenProvider?: GoogleAccessTokenProvider;
};

export type ConfirmationOrchestrationResult = {
  status: 'confirmed' | 'duplicate';
  command: ConfirmationCommand;
  provider: GoogleCalendarEventResult;
};

function sanitisedFailureCode(error: unknown): string {
  const candidate = error instanceof Error ? error.message : 'unknown_error';
  return /^[a-z0-9_]{1,80}$/.test(candidate)
    ? candidate
    : 'calendar_confirmation_failed';
}

export async function runConsultationConfirmation(
  input: ConfirmationOrchestrationInput,
  dependencies: ConfirmationOrchestratorDependencies,
): Promise<ConfirmationOrchestrationResult> {
  await dependencies.assertGatesEnabled();

  const preparation = prepareConfirmation(input);
  const { clientEventId, providerEventId } = preparation;

  const persisted = await dependencies.loadCalendarOperation(clientEventId);
  if (
    persisted?.providerEventId &&
    persisted.providerEventId !== providerEventId
  ) {
    throw new ConsultationConfirmationError('confirmation_provider_event_id_invalid');
  }

  if (
    persisted?.status === 'succeeded' &&
    persisted.meetUrl &&
    persisted.providerEventId === providerEventId &&
    isValidMeetUrl(persisted.meetUrl)
  ) {
    const result: ConfirmationCalendarResult = {
      clientEventId,
      providerEventId,
      meetUrl: persisted.meetUrl,
      conferenceStatus: 'success',
    };
    const command = buildConfirmationCommand({
      consultation: input.consultation,
      enquiry: input.enquiry,
      actorOwnerId: input.actorOwnerId,
      preparation,
      result,
      ids: newConfirmationIds(),
    });
    const confirmation = await dependencies.confirm(command);
    return { status: confirmation.status, command, provider: { ...result, htmlLink: null } };
  }

  if (persisted && (persisted.status === 'processing' || persisted.status === 'ambiguous')) {
    const existing = await getGoogleCalendarEventState({
      env: input.env,
      eventId: providerEventId,
      calendarId: input.calendarId,
      expectedMetadata: {
        consultationReference: preparation.calendarEvent.consultationReference,
        enquiryReference: preparation.calendarEvent.enquiryReference,
        clientEventId,
      },
      expectedStart: new Date(preparation.selectedStartUtc),
      expectedEnd: new Date(preparation.selectedEndUtc),
      fetchImpl: input.fetchImpl,
      tokenProvider: input.tokenProvider,
    });
    if (existing?.conferenceStatus === 'failure') {
      await dependencies.markOperationState({
        clientEventId,
        providerEventId,
        status: 'failed',
        sanitisedErrorCode: 'calendar_conference_failed',
      });
      throw new ConsultationConfirmationError('confirmation_conference_failed');
    }
    if (existing) {
      const reconciled = await reconcileGoogleMeetConference({
        env: input.env,
        eventId: providerEventId,
        calendarId: input.calendarId,
        expectedMetadata: {
          consultationReference: preparation.calendarEvent.consultationReference,
          enquiryReference: preparation.calendarEvent.enquiryReference,
          clientEventId,
        },
        expectedStart: new Date(preparation.selectedStartUtc),
        expectedEnd: new Date(preparation.selectedEndUtc),
        fetchImpl: input.fetchImpl,
        tokenProvider: input.tokenProvider,
      });
      return await confirmProviderResult(
        input,
        dependencies,
        preparation,
        reconciled,
        providerEventId,
        clientEventId,
      );
    }
  }

  await dependencies.markOperationState({
    clientEventId,
    providerEventId,
    status: 'processing',
    sanitisedErrorCode: null,
  });

  try {
    const provider = await createGoogleCalendarEventWithRetry({
      ...preparation.calendarEvent,
      env: input.env,
      fetchImpl: input.fetchImpl,
      tokenProvider: input.tokenProvider,
      verifyBeforeAttempt: async () => {
        await dependencies.verifyApprovalAndReservation({
          consultationId: input.consultation.id,
          clientEventId,
          providerEventId,
          expectedVersion: preparation.expectedVersion,
          actorOwnerId: input.actorOwnerId,
        });
      },
    });
    return await confirmProviderResult(
      input,
      dependencies,
      preparation,
      provider,
      providerEventId,
      clientEventId,
    );
  } catch (error) {
    const code = sanitisedFailureCode(error);
    await dependencies.markOperationState({
      clientEventId,
      providerEventId,
      status: code === 'calendar_rate_limited' || code === 'calendar_backend_error'
        ? 'ambiguous'
        : 'failed',
      sanitisedErrorCode: code,
    });
    throw error;
  }
}

async function confirmProviderResult(
  input: ConfirmationOrchestrationInput,
  dependencies: ConfirmationOrchestratorDependencies,
  preparation: ReturnType<typeof prepareConfirmation>,
  provider: GoogleCalendarEventResult,
  providerEventId: string,
  clientEventId: string,
): Promise<ConfirmationOrchestrationResult> {
  if (!GOOGLE_EVENT_ID_PATTERN.test(provider.providerEventId)) {
    throw new ConsultationConfirmationError('confirmation_provider_event_id_invalid');
  }
  if (provider.providerEventId !== providerEventId) {
    throw new ConsultationConfirmationError('confirmation_provider_event_id_mismatch');
  }
  const result: ConfirmationCalendarResult = {
    clientEventId,
    providerEventId,
    meetUrl: provider.meetUrl,
    conferenceStatus: 'success',
  };
  const command = buildConfirmationCommand({
    consultation: input.consultation,
    enquiry: input.enquiry,
    actorOwnerId: input.actorOwnerId,
    preparation,
    result,
    ids: newConfirmationIds(),
  });
  const confirmation = await dependencies.confirm(command);
  return { status: confirmation.status, command, provider };
}
