import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CONSULTATION_STATUS_LABELS } from '../../lib/consultation-states.ts';
import { formatUtcInstant, formatZonedDateTime } from '../../lib/email-format.ts';
import { TALKREACH_SCHEMA, type Database } from '../../types/database.ts';
import type { ConsultationBusinessStatus } from '../../types/consultation.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

export type OwnerDashboardData = {
  enquiryCount: number;
  pendingConsultationCount: number;
  confirmedConsultationCount: number;
  declinedConsultationCount: number;
  recentRequests: Array<{
    reference: string;
    clientName: string;
    type: string;
    submittedAt: string;
    consultationReference: string | null;
  }>;
};

export type EnquiryListItem = {
  reference: string;
  consultationReference: string | null;
  clientName: string;
  professionalRole: string;
  email: string;
  type: 'general' | 'consultation';
  submittedAt: string;
};

export type ConsultationListItem = {
  reference: string;
  enquiryReference: string;
  clientName: string;
  status: ConsultationBusinessStatus;
  statusLabel: string;
  requestedClientTime: string;
  requestedOwnerTime: string;
  submittedAt: string;
};

export type EnquiryDetailData = {
  reference: string;
  clientName: string;
  professionalRole: string;
  email: string;
  phone: string;
  clinicName: string | null;
  city: string | null;
  services: string[];
  requirements: string;
  submittedAt: string;
  type: 'general' | 'consultation';
  consultationReference: string | null;
  consultationStatusLabel: string | null;
};

export type ConsultationDetailData = {
  reference: string;
  enquiryReference: string;
  clientName: string;
  professionalRole: string;
  email: string;
  phone: string;
  services: string[];
  requestedClientTime: string;
  requestedOwnerTime: string;
  requestedStartUtc: string;
  durationMinutes: number;
  bufferMinutes: number;
  meetingMode: string;
  status: ConsultationBusinessStatus;
  statusLabel: string;
  availability: {
    status: string;
    checkedAt: string | null;
  };
  confirmedClientTime: string | null;
  confirmedOwnerTime: string | null;
  confirmedStartUtc: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  calendarStatus: string;
  calendarEventId: string | null;
  calendarOperationStatus: string | null;
  calendarOperationError: string | null;
  meetStatus: string;
  meetUrl: string | null;
  ownerNotes: string[];
  decisionHistory: Array<{
    action: string;
    createdAt: string;
  }>;
  clientTimezone: string;
  ownerTimezone: string;
};

function statusLabel(status: ConsultationBusinessStatus): string {
  return CONSULTATION_STATUS_LABELS[status] ?? status;
}

function verificationSummary(value: unknown): { status: string; checkedAt: string | null } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { status: 'not_checked', checkedAt: null };
  }
  const record = value as Record<string, unknown>;
  return {
    status: typeof record.status === 'string' ? record.status : 'not_checked',
    checkedAt:
      typeof record.checked_at === 'string' && record.checked_at
        ? formatUtcInstant(record.checked_at)
        : null,
  };
}

function matchesSearch(values: readonly string[], search: string): boolean {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  return values.some((value) => value.toLowerCase().includes(term));
}

export async function getOwnerDashboard(
  client: TalkreachClient,
): Promise<OwnerDashboardData> {
  const enquiriesResult = await client
    .from('enquiries')
    .select('id,public_reference,enquiry_type,full_name,created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  const consultationsResult = await client
    .from('consultation_requests')
    .select('id,public_reference,enquiry_id,business_status,created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  if (enquiriesResult.error || consultationsResult.error) {
    throw new Error('owner_data_unavailable');
  }

  const enquiries = enquiriesResult.data ?? [];
  const consultations = consultationsResult.data ?? [];
  const consultationByEnquiry = new Map(
    consultations.map((row) => [row.enquiry_id, row.public_reference] as const),
  );

  return {
    enquiryCount: enquiries.length,
    pendingConsultationCount: consultations.filter(
      (row) => row.business_status === 'pending_approval',
    ).length,
    confirmedConsultationCount: consultations.filter(
      (row) => row.business_status === 'confirmed',
    ).length,
    declinedConsultationCount: consultations.filter(
      (row) => row.business_status === 'declined',
    ).length,
    recentRequests: enquiries.slice(0, 8).map((row) => ({
      reference: row.public_reference,
      clientName: row.full_name,
      type: row.enquiry_type,
      submittedAt: formatUtcInstant(row.created_at),
      consultationReference: consultationByEnquiry.get(row.id) ?? null,
    })),
  };
}

export async function getEnquiryList(
  client: TalkreachClient,
  input: { search?: string; status?: string } = {},
): Promise<EnquiryListItem[]> {
  const result = await client
    .from('enquiries')
    .select('id,public_reference,enquiry_type,full_name,professional_role,email,created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  if (result.error) throw new Error('owner_data_unavailable');

  const consultationsResult = await client
    .from('consultation_requests')
    .select('enquiry_id,public_reference,business_status')
    .limit(300);
  if (consultationsResult.error) throw new Error('owner_data_unavailable');

  const consultationByEnquiry = new Map(
    (consultationsResult.data ?? []).map(
      (row) => [row.enquiry_id, row] as const,
    ),
  );
  const search = input.search ?? '';
  const requestedStatus = input.status ?? '';

  return (result.data ?? [])
    .filter((row) => {
      const consultation = consultationByEnquiry.get(row.id);
      if (requestedStatus && consultation?.business_status !== requestedStatus) return false;
      return matchesSearch(
        [row.public_reference, row.full_name, row.professional_role, row.email],
        search,
      );
    })
    .map((row) => {
      const consultation = consultationByEnquiry.get(row.id);
      return {
        reference: row.public_reference,
        consultationReference: consultation?.public_reference ?? null,
        clientName: row.full_name,
        professionalRole: row.professional_role,
        email: row.email,
        type: row.enquiry_type,
        submittedAt: formatUtcInstant(row.created_at),
      };
    });
}

export async function getConsultationList(
  client: TalkreachClient,
  input: { search?: string; status?: string } = {},
): Promise<ConsultationListItem[]> {
  const consultationsResult = await client
    .from('consultation_requests')
    .select('id,public_reference,enquiry_id,client_timezone,owner_timezone,requested_start_utc,business_status,created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  if (consultationsResult.error) throw new Error('owner_data_unavailable');

  const consultations = consultationsResult.data ?? [];
  const enquiryIds = consultations.map((row) => row.enquiry_id);
  const enquiriesResult = enquiryIds.length
    ? await client
        .from('enquiries')
        .select('id,public_reference,full_name')
        .in('id', enquiryIds)
        .limit(300)
    : { data: [], error: null };
  if (enquiriesResult.error) throw new Error('owner_data_unavailable');

  const enquiryById = new Map(
    (enquiriesResult.data ?? []).map((row) => [row.id, row] as const),
  );
  const search = input.search ?? '';
  const requestedStatus = input.status ?? '';

  return consultations
    .filter((row) => {
      if (requestedStatus && row.business_status !== requestedStatus) return false;
      const enquiry = enquiryById.get(row.enquiry_id);
      return matchesSearch(
        [
          row.public_reference,
          enquiry?.public_reference ?? '',
          enquiry?.full_name ?? '',
        ],
        search,
      );
    })
    .map((row) => {
      const enquiry = enquiryById.get(row.enquiry_id);
      return {
        reference: row.public_reference,
        enquiryReference: enquiry?.public_reference ?? '',
        clientName: enquiry?.full_name ?? '',
        status: row.business_status,
        statusLabel: statusLabel(row.business_status),
        requestedClientTime: formatZonedDateTime(row.requested_start_utc, row.client_timezone),
        requestedOwnerTime: formatZonedDateTime(row.requested_start_utc, row.owner_timezone),
        submittedAt: formatUtcInstant(row.created_at),
      };
    });
}

async function serviceLabels(
  client: TalkreachClient,
  enquiryId: string,
): Promise<string[]> {
  const result = await client
    .from('enquiry_services')
    .select('service_code')
    .eq('enquiry_id', enquiryId)
    .order('service_code');
  if (result.error) throw new Error('owner_data_unavailable');
  return (result.data ?? []).map((row) => row.service_code);
}

export async function getEnquiryDetail(
  client: TalkreachClient,
  reference: string,
): Promise<EnquiryDetailData | null> {
  const enquiryResult = await client
    .from('enquiries')
    .select('*')
    .eq('public_reference', reference)
    .maybeSingle();
  if (enquiryResult.error) throw new Error('owner_data_unavailable');
  const enquiry = enquiryResult.data;
  if (!enquiry) return null;

  const consultationResult = await client
    .from('consultation_requests')
    .select('public_reference,business_status')
    .eq('enquiry_id', enquiry.id)
    .maybeSingle();
  if (consultationResult.error) throw new Error('owner_data_unavailable');

  return {
    reference: enquiry.public_reference,
    clientName: enquiry.full_name,
    professionalRole: enquiry.professional_role,
    email: enquiry.email,
    phone: enquiry.phone_e164,
    clinicName: enquiry.clinic_name,
    city: enquiry.city,
    services: await serviceLabels(client, enquiry.id),
    requirements: enquiry.requirements,
    submittedAt: formatUtcInstant(enquiry.created_at),
    type: enquiry.enquiry_type,
    consultationReference: consultationResult.data?.public_reference ?? null,
    consultationStatusLabel: consultationResult.data
      ? statusLabel(consultationResult.data.business_status)
      : null,
  };
}

export async function getConsultationDetail(
  client: TalkreachClient,
  reference: string,
): Promise<ConsultationDetailData | null> {
  const consultationResult = await client
    .from('consultation_requests')
    .select('*')
    .eq('public_reference', reference)
    .maybeSingle();
  if (consultationResult.error) throw new Error('owner_data_unavailable');
  const consultation = consultationResult.data;
  if (!consultation) return null;

  const enquiryResult = await client
    .from('enquiries')
    .select('public_reference,full_name,professional_role,email,phone_e164')
    .eq('id', consultation.enquiry_id)
    .maybeSingle();
  if (enquiryResult.error || !enquiryResult.data) throw new Error('owner_data_unavailable');
  const enquiry = enquiryResult.data;

  const notesResult = await client
    .from('owner_private_notes')
    .select('note,created_at')
    .eq('consultation_id', consultation.id)
    .order('created_at', { ascending: false })
    .limit(50);
  if (notesResult.error) throw new Error('owner_data_unavailable');

  const actionsResult = await client
    .from('approval_actions')
    .select('action,created_at')
    .eq('consultation_id', consultation.id)
    .order('created_at', { ascending: false })
    .limit(50);
  if (actionsResult.error) throw new Error('owner_data_unavailable');

  const calendarOperationResult = await client
    .from('calendar_operations')
    .select('status,provider_event_id,meet_url,sanitised_error_code')
    .eq('consultation_id', consultation.id)
    .order('created_at', { ascending: false })
    .limit(1);
  if (calendarOperationResult.error) throw new Error('owner_data_unavailable');
  const calendarOperation = calendarOperationResult.data?.[0] ?? null;

  const effectiveStart =
    consultation.confirmed_start_utc ??
    consultation.proposed_start_utc ??
    consultation.requested_start_utc;

  return {
    reference: consultation.public_reference,
    enquiryReference: enquiry.public_reference,
    clientName: enquiry.full_name,
    professionalRole: enquiry.professional_role,
    email: enquiry.email,
    phone: enquiry.phone_e164,
    services: await serviceLabels(client, consultation.enquiry_id),
    requestedClientTime: formatZonedDateTime(effectiveStart, consultation.client_timezone),
    requestedOwnerTime: formatZonedDateTime(effectiveStart, consultation.owner_timezone),
    requestedStartUtc: formatUtcInstant(effectiveStart),
    durationMinutes: consultation.duration_minutes,
    bufferMinutes: consultation.buffer_minutes,
    meetingMode: consultation.meeting_mode,
    status: consultation.business_status,
    statusLabel: statusLabel(consultation.business_status),
    confirmedClientTime: consultation.confirmed_start_utc
      ? formatZonedDateTime(consultation.confirmed_start_utc, consultation.client_timezone)
      : null,
    confirmedOwnerTime: consultation.confirmed_start_utc
      ? formatZonedDateTime(consultation.confirmed_start_utc, consultation.owner_timezone)
      : null,
    confirmedStartUtc: consultation.confirmed_start_utc
      ? formatUtcInstant(consultation.confirmed_start_utc)
      : null,
    approvedAt: consultation.approved_at
      ? formatUtcInstant(consultation.approved_at)
      : null,
    approvedBy: consultation.approved_by,
    availability: verificationSummary(consultation.availability_verification),
    calendarStatus: consultation.calendar_status,
    calendarEventId: consultation.google_calendar_event_id,
    calendarOperationStatus: calendarOperation?.status ?? null,
    calendarOperationError: calendarOperation?.sanitised_error_code ?? null,
    meetStatus: consultation.meet_status,
    meetUrl: consultation.google_meet_url,
    ownerNotes: (notesResult.data ?? []).map((row) => row.note),
    decisionHistory: (actionsResult.data ?? []).map((row) => ({
      action: row.action,
      createdAt: formatUtcInstant(row.created_at),
    })),
    clientTimezone: consultation.client_timezone,
    ownerTimezone: consultation.owner_timezone,
  };
}
