import type {
  ApprovalAction,
  CalendarSyncStatus,
  ConsultationBusinessStatus,
  EnquirySource,
  EnquiryType,
  MeetGenerationStatus,
  OperationStatus,
  ReviewTokenPurpose,
} from './consultation.ts';

export const TALKREACH_SCHEMA = 'talkreach' as const;

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type OwnerProfileRow = {
  id: string;
  auth_user_id: string | null;
  email: string;
  display_name: string;
  active: boolean;
  mfa_enforced: boolean;
  created_at: string;
  updated_at: string;
};

type ServiceCatalogueRow = {
  service_code: string;
  label: string;
  is_combined_package: boolean;
  active: boolean;
  created_at: string;
};

type EnquiryRow = {
  id: string;
  public_reference: string;
  enquiry_type: EnquiryType;
  full_name: string;
  professional_role: string;
  email: string;
  phone_e164: string;
  clinic_name: string | null;
  city: string | null;
  social_profile_url: string | null;
  requirements: string;
  source: EnquirySource;
  privacy_acknowledged: boolean;
  privacy_acknowledged_at: string;
  idempotency_key: string;
  payload_fingerprint: string;
  created_at: string;
  updated_at: string;
};

type EnquiryServiceRow = {
  enquiry_id: string;
  service_code: string;
  created_at: string;
};

export type ConsultationRequestRow = {
  id: string;
  public_reference: string;
  enquiry_id: string;
  requested_owner_local_date: string;
  requested_owner_local_time: string;
  owner_timezone: string;
  client_timezone: string;
  requested_client_local_date: string;
  requested_client_local_time: string;
  requested_start_utc: string;
  requested_end_utc: string;
  requested_occupied_until_utc: string;
  confirmed_start_utc: string | null;
  confirmed_end_utc: string | null;
  confirmed_owner_local_date: string | null;
  confirmed_owner_local_time: string | null;
  confirmed_client_local_date: string | null;
  confirmed_client_local_time: string | null;
  duration_minutes: number;
  buffer_minutes: number;
  meeting_mode: string;
  business_status: ConsultationBusinessStatus;
  calendar_status: CalendarSyncStatus;
  meet_status: MeetGenerationStatus;
  google_calendar_event_id: string | null;
  google_meet_url: string | null;
  approved_at: string | null;
  approved_by: string | null;
  reservation_release_requested: boolean;
  version: number;
  rescheduled_from: string | null;
  reschedule_reason: string | null;
  proposed_start_utc: string | null;
  proposed_end_utc: string | null;
  proposed_occupied_until_utc: string | null;
  proposed_owner_local_date: string | null;
  proposed_owner_local_time: string | null;
  proposed_client_local_date: string | null;
  proposed_client_local_time: string | null;
  availability_verification: Json;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  completed_at: string | null;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
};

type BookingAvailabilitySettingsRow = {
  singleton: boolean;
  working_days: number[];
  appointment_start_local: string | null;
  appointment_end_local: string | null;
  slot_interval_minutes: number;
  duration_minutes: number;
  buffer_minutes: number;
  min_lead_minutes: number;
  booking_horizon_days: number;
  owner_timezone: string;
  client_timezone_fallback: string;
  booking_enabled: boolean;
  created_at: string;
  updated_at: string;
};

type AvailabilityOverrideRow = {
  id: string;
  kind: 'holiday' | 'blocked_date' | 'date_override';
  override_date: string;
  owner_timezone: string;
  is_available: boolean;
  start_local: string | null;
  end_local: string | null;
  created_at: string;
  updated_at: string;
};

type ConsultationReservationRow = {
  id: string;
  consultation_id: string;
  kind: 'original' | 'replacement';
  status: Extract<
    ConsultationBusinessStatus,
    'approval_processing' | 'confirmed' | 'reschedule_proposed'
  >;
  occupied_from_utc: string;
  occupied_until_utc: string;
  active: boolean;
  released_at: string | null;
  release_reason: string | null;
  created_at: string;
  updated_at: string;
};

type ReviewTokenRow = {
  id: string;
  consultation_id: string;
  purpose: ReviewTokenPurpose;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  used_at: string | null;
  created_at: string;
};

type ApprovalActionRow = {
  id: string;
  consultation_id: string;
  actor_owner_id: string;
  action: ApprovalAction;
  idempotency_key: string;
  decision_note: string | null;
  proposed_local_date: string | null;
  proposed_local_time: string | null;
  created_at: string;
};

type OwnerPrivateNoteRow = {
  id: string;
  consultation_id: string;
  actor_owner_id: string;
  note: string;
  idempotency_key: string;
  created_at: string;
};

type NotificationDeliveryRow = {
  id: string;
  operation_type: string;
  enquiry_id: string | null;
  consultation_id: string | null;
  recipient_email: string;
  idempotency_key: string;
  status: OperationStatus;
  attempt_count: number;
  next_retry_at: string | null;
  provider_message_id: string | null;
  sanitised_error_code: string | null;
  template_key: string | null;
  provider_name: string | null;
  lease_owner: string | null;
  leased_until_utc: string | null;
  updated_at: string;
  dispatch_phase:
    | 'claimed'
    | 'sending'
    | 'provider_accepted'
    | 'retryable_rejected'
    | 'permanent_failure'
    | 'ambiguous'
    | 'cancelled';
  lease_token: string | null;
  send_started_at: string | null;
  provider_accepted_at: string | null;
  created_at: string;
  completed_at: string | null;
};

type CalendarOperationRow = {
  id: string;
  operation_type: string;
  consultation_id: string;
  client_event_id: string;
  idempotency_key: string;
  status: OperationStatus;
  attempt_count: number;
  next_retry_at: string | null;
  provider_event_id: string | null;
  meet_url: string | null;
  sanitised_error_code: string | null;
  created_at: string;
  completed_at: string | null;
};

type AuditLogRow = {
  id: number;
  actor_type: 'system' | 'owner' | 'service';
  actor_owner_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
};

export interface Database {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
    Constants: Record<string, never>;
  };
  talkreach: {
    Tables: {
      owner_profiles: Table<
        OwnerProfileRow,
        Partial<OwnerProfileRow> & { email: string; display_name: string },
        Partial<OwnerProfileRow>
      >;
      service_catalogue: Table<
        ServiceCatalogueRow,
        Partial<ServiceCatalogueRow> & { service_code: string; label: string },
        Partial<ServiceCatalogueRow>
      >;
      enquiries: Table<
        EnquiryRow,
        Partial<EnquiryRow> & {
          public_reference: string;
          enquiry_type: EnquiryType;
          full_name: string;
          professional_role: string;
          email: string;
          phone_e164: string;
          requirements: string;
          source: EnquirySource;
          privacy_acknowledged_at: string;
          idempotency_key: string;
          payload_fingerprint: string;
        },
        Partial<EnquiryRow>
      >;
      enquiry_services: Table<
        EnquiryServiceRow,
        { enquiry_id: string; service_code: string },
        Partial<EnquiryServiceRow>
      >;
      consultation_requests: Table<
        ConsultationRequestRow,
        Partial<ConsultationRequestRow> & {
          public_reference: string;
          enquiry_id: string;
          client_timezone: string;
          requested_start_utc: string;
          requested_end_utc: string;
          requested_occupied_until_utc: string;
          idempotency_key: string;
        },
        Partial<ConsultationRequestRow>
      >;
      booking_availability_settings: Table<
        BookingAvailabilitySettingsRow,
        Partial<BookingAvailabilitySettingsRow>,
        Partial<BookingAvailabilitySettingsRow>
      >;
      availability_overrides: Table<
        AvailabilityOverrideRow,
        Partial<AvailabilityOverrideRow> & {
          kind: 'holiday' | 'blocked_date' | 'date_override';
          override_date: string;
          owner_timezone: string;
          is_available: boolean;
        },
        Partial<AvailabilityOverrideRow>
      >;
      consultation_reservations: Table<
        ConsultationReservationRow,
        Partial<ConsultationReservationRow> & {
          consultation_id: string;
          status: 'approval_processing' | 'confirmed' | 'reschedule_proposed';
          occupied_from_utc: string;
          occupied_until_utc: string;
        },
        Partial<ConsultationReservationRow>
      >;
      review_tokens: Table<
        ReviewTokenRow,
        Partial<ReviewTokenRow> & {
          consultation_id: string;
          purpose: ReviewTokenPurpose;
          token_hash: string;
          expires_at: string;
        },
        Partial<ReviewTokenRow>
      >;
      approval_actions: Table<
        ApprovalActionRow,
        Partial<ApprovalActionRow> & {
          consultation_id: string;
          actor_owner_id: string;
          action: ApprovalAction;
          idempotency_key: string;
        },
        Partial<ApprovalActionRow>
      >;
      notification_deliveries: Table<
        NotificationDeliveryRow,
        Partial<NotificationDeliveryRow> & {
          operation_type: string;
          recipient_email: string;
          idempotency_key: string;
        },
        Partial<NotificationDeliveryRow>
      >;
      calendar_operations: Table<
        CalendarOperationRow,
        Partial<CalendarOperationRow> & {
          operation_type: string;
          consultation_id: string;
          idempotency_key: string;
        },
        Partial<CalendarOperationRow>
      >;
      audit_logs: Table<
        AuditLogRow,
        Partial<AuditLogRow> & {
          action: string;
          entity_type: string;
        },
        Partial<AuditLogRow>
      >;
      owner_private_notes: Table<
        OwnerPrivateNoteRow,
        Partial<OwnerPrivateNoteRow> & {
          consultation_id: string;
          actor_owner_id: string;
          note: string;
          idempotency_key: string;
        },
        Partial<OwnerPrivateNoteRow>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      is_valid_iana_timezone: {
        Args: { value: string };
        Returns: boolean;
      };
      is_allowlisted_owner: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      submit_enquiry: {
        Args: { p_payload: Json };
        Returns: Json;
      };
      claim_notification_deliveries: {
        Args: {
          p_worker_id: string;
          p_limit?: number;
          p_lease_seconds?: number;
        };
        Returns: NotificationDeliveryRow[];
      };
      finalise_expired_notification_leases: {
        Args: Record<string, never>;
        Returns: number;
      };
      start_notification_delivery: {
        Args: {
          p_delivery_id: string;
          p_claim_token: string;
          p_worker_id?: string | null;
        };
        Returns: undefined;
      };
      complete_notification_delivery: {
        Args: {
          p_delivery_id: string;
          p_status: OperationStatus;
          p_claim_token: string;
          p_provider_message_id?: string | null;
          p_sanitised_error_code?: string | null;
          p_retry_delay_seconds?: number | null;
          p_worker_id?: string | null;
        };
        Returns: undefined;
      };
      assert_owner_aal2: {
        Args: { p_expected_email?: string };
        Returns: string;
      };
      owner_record_server_availability_check: {
        Args: {
          p_public_reference: string;
          p_operation: 'approve' | 'propose_alternative';
          p_selected_start_utc: string;
          p_status: 'clear' | 'busy' | 'error';
          p_checked_at: string;
          p_source: string;
          p_owner_auth_user_id: string;
        };
        Returns: Json;
      };
      owner_decide_consultation: {
        Args: {
          p_public_reference: string;
          p_action: ApprovalAction;
          p_note: string | null;
          p_proposed_owner_local_date: string | null;
          p_proposed_owner_local_time: string | null;
          p_idempotency_key: string;
          p_correlation_id: string;
        };
        Returns: Json;
      };
      owner_record_note: {
        Args: {
          p_public_reference: string;
          p_note: string;
          p_idempotency_key: string;
          p_correlation_id: string;
        };
        Returns: Json;
      };
      owner_mark_calendar_operation_state: {
        Args: {
          p_client_event_id: string;
          p_status: 'pending' | 'processing' | 'failed' | 'ambiguous' | 'cancelled';
          p_sanitised_error_code: string | null;
          p_provider_event_id: string | null;
        };
        Returns: Json;
      };
      owner_confirm_consultation: {
        Args: {
          p_public_reference: string;
          p_client_event_id: string;
          p_provider_event_id: string;
          p_google_meet_url: string;
          p_expected_version: number;
          p_calendar_start_utc: string;
          p_calendar_end_utc: string;
          p_actor_owner_id: string;
          p_idempotency_key: string;
          p_correlation_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      enquiry_type: EnquiryType;
      override_kind: 'holiday' | 'blocked_date' | 'date_override';
      reservation_kind: 'original' | 'replacement';
      consultation_status: ConsultationBusinessStatus;
      calendar_sync_status: CalendarSyncStatus;
      meet_generation_status: MeetGenerationStatus;
      operation_status: OperationStatus;
      approval_action: ApprovalAction;
      review_token_purpose: ReviewTokenPurpose;
    };
    CompositeTypes: Record<string, never>;
    Constants: Record<string, never>;
  };
}
