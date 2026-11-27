import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.ts';
import { TALKREACH_SCHEMA } from '../types/database.ts';
import { consultationConfig } from '../lib/consultation-config.ts';
import { isPublicBookingAuthorized } from '../lib/feature-flags.ts';
import {
  detectClientTimeZone,
  isValidIanaTimeZone,
} from '../lib/timezone.ts';
import {
  generateOwnerAvailabilitySlots,
  type AvailabilitySlot,
  type TimeRange,
} from '../lib/availability.ts';
import type {
  AvailabilityDateOverride,
  BookingConfiguration,
} from '../types/consultation.ts';
import { createSupabaseServiceClient } from './supabase.ts';
import {
  getGoogleBusyRanges,
} from './google/calendar-freebusy.ts';
import { GOOGLE_OAUTH_ENV_KEYS } from './google/oauth-config.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

export type PublicAvailabilityResult =
  | {
      status: 'available';
      config: BookingConfiguration;
      slots: readonly AvailabilitySlot[];
      detectedClientTimezone: string;
    }
  | { status: 'disabled'; slots: readonly never[] }
  | { status: 'unavailable'; slots: readonly never[] };

type SettingsRow = {
  working_days: number[] | null;
  appointment_start_local: string | null;
  appointment_end_local: string | null;
  slot_interval_minutes: number | null;
  duration_minutes: number | null;
  buffer_minutes: number | null;
  min_lead_minutes: number | null;
  booking_horizon_days: number | null;
  client_timezone_fallback: string | null;
  booking_enabled: boolean | null;
};

type OverrideRow = {
  kind: string | null;
  override_date: string | null;
  is_available: boolean | null;
  start_local: string | null;
  end_local: string | null;
};

type ReservationRow = {
  occupied_from_utc: string | null;
  occupied_until_utc: string | null;
};

function asConfiguration(row: SettingsRow): BookingConfiguration | null {
  const start = row.appointment_start_local;
  const end = row.appointment_end_local;
  const fallback = row.client_timezone_fallback;

  if (
    !start ||
    !end ||
    !fallback ||
    !isValidIanaTimeZone(fallback) ||
    !Array.isArray(row.working_days) ||
    row.working_days.some((day) => day < 0 || day > 6)
  ) {
    return null;
  }

  const values = [
    row.slot_interval_minutes,
    row.duration_minutes,
    row.buffer_minutes,
    row.min_lead_minutes,
    row.booking_horizon_days,
  ];
  if (values.some((value) => typeof value !== 'number' || !Number.isFinite(value))) {
    return null;
  }

  return {
    ...consultationConfig,
    workingDays: row.working_days,
    appointmentStartLocal: start,
    appointmentEndLocal: end,
    slotIntervalMinutes: row.slot_interval_minutes as number,
    durationMinutes: row.duration_minutes as number,
    bufferMinutes: row.buffer_minutes as number,
    minLeadMinutes: row.min_lead_minutes as number,
    bookingHorizonDays: row.booking_horizon_days as number,
    clientTimezoneFallback: 'Asia/Kolkata',
    bookingEnabled: row.booking_enabled === true,
    enquirySubmissionEnabled: consultationConfig.enquirySubmissionEnabled,
  };
}

function mapOverrides(rows: readonly OverrideRow[]): {
  holidays: string[];
  blockedDates: string[];
  dateOverrides: AvailabilityDateOverride[];
} {
  const holidays: string[] = [];
  const blockedDates: string[] = [];
  const dateOverrides: AvailabilityDateOverride[] = [];

  for (const row of rows) {
    if (!row.override_date) continue;
    if (row.kind === 'holiday') holidays.push(row.override_date);
    if (row.kind === 'blocked_date') blockedDates.push(row.override_date);
    if (row.kind !== 'date_override') continue;
    dateOverrides.push({
      date: row.override_date,
      isAvailable: row.is_available === true,
      startLocal: row.start_local,
      endLocal: row.end_local,
    });
  }

  return { holidays, blockedDates, dateOverrides };
}

function mapReservationRanges(rows: readonly ReservationRow[]): TimeRange[] {
  const ranges: TimeRange[] = [];
  for (const row of rows) {
    if (!row.occupied_from_utc || !row.occupied_until_utc) continue;
    const start = new Date(row.occupied_from_utc);
    const end = new Date(row.occupied_until_utc);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    if (end.getTime() <= start.getTime()) continue;
    ranges.push({ start, end });
  }
  return ranges;
}

export async function getPublicAvailability(input: {
  env?: Record<string, string | undefined>;
  clientTimezone?: string;
  now?: Date;
  client?: TalkreachClient;
} = {}): Promise<PublicAvailabilityResult> {
  const env = input.env ?? (process.env as Record<string, string | undefined>);

  if (!isPublicBookingAuthorized(env, consultationConfig, {
    futureIntegrationsConfigured: false,
  })) {
    return { status: 'disabled', slots: [] };
  }

  const detectedClientTimezone = detectClientTimeZone(
    input.clientTimezone,
    consultationConfig.clientTimezoneFallback,
  );

  try {
    const client = input.client ?? createSupabaseServiceClient(env);
    const [settingsResult, overridesResult, reservationsResult] = await Promise.all([
      client
        .from('booking_availability_settings')
        .select(
          'working_days, appointment_start_local, appointment_end_local, slot_interval_minutes, duration_minutes, buffer_minutes, min_lead_minutes, booking_horizon_days, client_timezone_fallback, booking_enabled',
        )
        .eq('singleton', true)
        .maybeSingle(),
      client
        .from('availability_overrides')
        .select('kind, override_date, is_available, start_local, end_local'),
      client
        .from('consultation_reservations')
        .select('occupied_from_utc, occupied_until_utc')
        .eq('active', true),
    ]);

    if (
      settingsResult.error ||
      overridesResult.error ||
      reservationsResult.error ||
      !settingsResult.data
    ) {
      return { status: 'unavailable', slots: [] };
    }

    const config = asConfiguration(settingsResult.data as SettingsRow);
    if (
      !config ||
      !isPublicBookingAuthorized(env, config, { futureIntegrationsConfigured: false })
    ) {
      return { status: 'disabled', slots: [] };
    }

    const overrides = mapOverrides((overridesResult.data ?? []) as OverrideRow[]);
    const activeConfig: BookingConfiguration = {
      ...config,
      ...overrides,
      suggestedWindow: { ...config.suggestedWindow, active: false },
    };

    const slots = generateOwnerAvailabilitySlots({
      config: activeConfig,
      now: input.now ?? new Date(),
      clientTimezone: detectedClientTimezone,
      existingRanges: mapReservationRanges(
        (reservationsResult.data ?? []) as ReservationRow[],
      ),
      googleBusyRanges: [],
    });

    return {
      status: 'available',
      config: activeConfig,
      slots,
      detectedClientTimezone,
    };
  } catch {
    return { status: 'unavailable', slots: [] };
  }
}

export type GoogleBusyProvider = (input: {
  env: Record<string, string | undefined>;
  config: BookingConfiguration;
  timeMin: Date;
  timeMax: Date;
}) => Promise<readonly TimeRange[]>;

export type AuthorizedAvailabilityResult =
  | {
      status: 'available';
      slots: readonly AvailabilitySlot[];
      googleBusyRanges: readonly TimeRange[];
      detectedClientTimezone: string;
    }
  | { status: 'unavailable'; slots: readonly never[]; googleBusyRanges: readonly never[] };

export async function getAuthorizedAvailabilityWithGoogleBusy(input: {
  env?: Record<string, string | undefined>;
  config?: BookingConfiguration;
  now?: Date;
  clientTimezone?: string;
  existingRanges?: readonly TimeRange[];
  busyProvider?: GoogleBusyProvider;
}): Promise<AuthorizedAvailabilityResult> {
  const env = input.env ?? (process.env as Record<string, string | undefined>);
  if (env[GOOGLE_OAUTH_ENV_KEYS.integrationReady] !== 'true') {
    return { status: 'unavailable', slots: [], googleBusyRanges: [] };
  }

  const config = input.config ?? consultationConfig;
  const now = input.now ?? new Date();
  if (Number.isNaN(now.getTime())) {
    return { status: 'unavailable', slots: [], googleBusyRanges: [] };
  }

  const detectedClientTimezone = detectClientTimeZone(
    input.clientTimezone,
    config.clientTimezoneFallback,
  );
  const timeMax = new Date(
    now.getTime() + (config.bookingHorizonDays + 2) * 86_400_000,
  );

  try {
    const provider: GoogleBusyProvider =
      input.busyProvider ??
      (async ({ env: providerEnv, timeMin, timeMax: providerMax }) =>
        getGoogleBusyRanges({
          env: providerEnv,
          timeMin,
          timeMax: providerMax,
          calendarId: config.calendarId,
        }));

    const googleBusyRanges = await provider({
      env,
      config,
      timeMin: now,
      timeMax,
    });
    if (!Array.isArray(googleBusyRanges)) {
      return { status: 'unavailable', slots: [], googleBusyRanges: [] };
    }

    const slots = generateOwnerAvailabilitySlots({
      config,
      now,
      clientTimezone: detectedClientTimezone,
      existingRanges: input.existingRanges ?? [],
      googleBusyRanges,
    });

    return {
      status: 'available',
      slots,
      googleBusyRanges,
      detectedClientTimezone,
    };
  } catch {
    return { status: 'unavailable', slots: [], googleBusyRanges: [] };
  }
}
