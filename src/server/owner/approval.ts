import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { validateSelectedSlot } from '../../lib/availability.ts';
import { consultationConfig } from '../../lib/consultation-config.ts';
import { getGoogleBusyRanges } from '../google/calendar-freebusy.ts';
import { GOOGLE_OAUTH_ENV_KEYS } from '../google/oauth-config.ts';
import { createSupabaseServiceClient } from '../supabase.ts';
import { TALKREACH_SCHEMA, type Database, type ConsultationRequestRow } from '../../types/database.ts';
import type { BookingConfiguration } from '../../types/consultation.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

export type OwnerAvailabilityVerification =
  | { ok: true; checkedAt: string }
  | { ok: false; error: string };

type AvailabilityOperation = 'approve' | 'propose_alternative';
type AvailabilityStatus = 'clear' | 'busy' | 'error';

async function recordServerAvailabilityCheck(input: {
  client: TalkreachClient;
  publicReference: string;
  operation: AvailabilityOperation;
  selectedStart: string;
  status: AvailabilityStatus;
  checkedAt: string;
  ownerUserId: string;
}): Promise<boolean> {
  const result = await input.client.rpc('owner_record_server_availability_check', {
    p_public_reference: input.publicReference,
    p_operation: input.operation,
    p_selected_start_utc: input.selectedStart,
    p_status: input.status,
    p_checked_at: input.checkedAt,
    p_source: 'owner_workspace_server',
    p_owner_auth_user_id: input.ownerUserId,
  });
  return !result.error;
}

function buildConfiguration(row: {
  working_days: number[];
  appointment_start_local: string | null;
  appointment_end_local: string | null;
  slot_interval_minutes: number;
  duration_minutes: number;
  buffer_minutes: number;
  min_lead_minutes: number;
  booking_horizon_days: number;
  booking_enabled: boolean;
}): BookingConfiguration | null {
  if (
    !Array.isArray(row.working_days) ||
    row.working_days.length === 0 ||
    row.appointment_start_local === null ||
    row.appointment_end_local === null
  ) {
    return null;
  }

  return {
    ...consultationConfig,
    workingDays: row.working_days,
    appointmentStartLocal: row.appointment_start_local,
    appointmentEndLocal: row.appointment_end_local,
    slotIntervalMinutes: row.slot_interval_minutes,
    durationMinutes: row.duration_minutes,
    bufferMinutes: row.buffer_minutes,
    minLeadMinutes: row.min_lead_minutes,
    bookingHorizonDays: row.booking_horizon_days,
    bookingEnabled: row.booking_enabled,
  };
}

export async function verifyConsultationAvailabilityForOwner(input: {
  client: TalkreachClient;
  consultation: ConsultationRequestRow;
  ownerUserId: string;
  proposedStartUtcISO?: string;
}): Promise<OwnerAvailabilityVerification> {
  const settingsResult = await input.client
    .from('booking_availability_settings')
    .select('*')
    .eq('singleton', true)
    .maybeSingle();

  if (settingsResult.error || !settingsResult.data) {
    return { ok: false, error: 'owner_availability_missing' };
  }

  const config = buildConfiguration(settingsResult.data);
  if (!config) return { ok: false, error: 'owner_availability_missing' };

  const overrideResult = await input.client
    .from('availability_overrides')
    .select('kind,override_date,is_available,start_local,end_local')
    .order('override_date');

  if (overrideResult.error) {
    return { ok: false, error: 'owner_availability_unavailable' };
  }

  const overrides = overrideResult.data ?? [];
  config.holidays = overrides
    .filter((row) => row.kind === 'holiday')
    .map((row) => row.override_date);
  config.blockedDates = overrides
    .filter((row) => row.kind === 'blocked_date')
    .map((row) => row.override_date);
  config.dateOverrides = overrides
    .filter((row) => row.kind === 'date_override')
    .map((row) => ({
      date: row.override_date,
      isAvailable: row.is_available,
      startLocal: row.start_local,
      endLocal: row.end_local,
    }));

  const reservationResult = await input.client
    .from('consultation_reservations')
    .select('consultation_id,occupied_from_utc,occupied_until_utc')
    .eq('active', true);

  if (reservationResult.error) {
    return { ok: false, error: 'reservation_check_unavailable' };
  }

  const selectedStart =
    input.proposedStartUtcISO ??
    input.consultation.requested_start_utc;
  const selectedStartMs = new Date(selectedStart).getTime();
  if (!Number.isFinite(selectedStartMs)) {
    return { ok: false, error: 'invalid_slot' };
  }

  const existingRanges = (reservationResult.data ?? [])
    .filter((row) => row.consultation_id !== input.consultation.id)
    .flatMap((row) => {
      const start = new Date(row.occupied_from_utc);
      const end = new Date(row.occupied_until_utc);
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return [];
      return [{ start, end }];
    });

  if (!input.ownerUserId) {
    return { ok: false, error: 'owner_identity_missing' };
  }

  let serviceClient: TalkreachClient;
  try {
    serviceClient = createSupabaseServiceClient();
  } catch {
    return { ok: false, error: 'availability_check_not_recorded' };
  }

  const operation: AvailabilityOperation = input.proposedStartUtcISO
    ? 'propose_alternative'
    : 'approve';
  const recordBase = {
    client: serviceClient,
    publicReference: input.consultation.public_reference,
    operation,
    selectedStart: new Date(selectedStartMs).toISOString(),
    ownerUserId: input.ownerUserId,
  };

  const env = process.env as Record<string, string | undefined>;
  if (env[GOOGLE_OAUTH_ENV_KEYS.integrationReady] !== 'true') {
    await recordServerAvailabilityCheck({
      ...recordBase,
      status: 'error',
      checkedAt: new Date().toISOString(),
    });
    return { ok: false, error: 'calendar_verification_unavailable' };
  }

  let googleBusyRanges: readonly { start: Date; end: Date }[] = [];
  try {
    googleBusyRanges = await getGoogleBusyRanges({
      env,
      timeMin: new Date(selectedStartMs - 60 * 60_000),
      timeMax: new Date(selectedStartMs + 2 * 60 * 60_000),
      calendarId: 'primary',
    });
  } catch {
    await recordServerAvailabilityCheck({
      ...recordBase,
      status: 'error',
      checkedAt: new Date().toISOString(),
    });
    return { ok: false, error: 'calendar_verification_failed' };
  }

  const validation = validateSelectedSlot({
    selectedSlotUtcISO: selectedStart,
    config,
    existingRanges,
    googleBusyRanges,
    clientTimezone: input.consultation.client_timezone,
  });

  if (!validation.valid) {
    await recordServerAvailabilityCheck({
      ...recordBase,
      status: 'busy',
      checkedAt: new Date().toISOString(),
    });
    return { ok: false, error: validation.error ?? 'slot_unavailable' };
  }

  const checkedAt = new Date().toISOString();
  const recorded = await recordServerAvailabilityCheck({
    ...recordBase,
    status: 'clear',
    checkedAt,
  });

  if (!recorded) {
    return { ok: false, error: 'availability_check_not_recorded' };
  }

  return { ok: true, checkedAt };
}
