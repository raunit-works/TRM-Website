create schema if not exists talkreach;

create type talkreach.enquiry_type as enum ('general', 'consultation');

create type talkreach.consultation_status as enum (
  'pending_approval',
  'approval_processing',
  'confirmed',
  'reschedule_proposed',
  'declined',
  'cancelled',
  'completed',
  'expired'
);

create type talkreach.calendar_sync_status as enum (
  'not_required',
  'pending',
  'synced',
  'failed',
  'cancelled',
  'reconciliation_required'
);

create type talkreach.meet_generation_status as enum (
  'not_generated',
  'generated',
  'failed',
  'revoked'
);

create type talkreach.operation_status as enum (
  'pending',
  'processing',
  'succeeded',
  'failed',
  'ambiguous',
  'cancelled'
);

create type talkreach.approval_action as enum (
  'approve',
  'decline',
  'propose_alternative',
  'reschedule',
  'cancel'
);

create type talkreach.review_token_purpose as enum (
  'owner_approval',
  'reschedule_approval',
  'cancellation_approval'
);

create type talkreach.override_kind as enum (
  'holiday',
  'blocked_date',
  'date_override'
);

create type talkreach.reservation_kind as enum (
  'original',
  'replacement'
);

create or replace function talkreach.is_valid_iana_timezone(value text)
returns boolean
language plpgsql
stable
set search_path = pg_catalog, public
as $$
declare
  is_valid boolean;
begin
  select exists (
    select 1
    from pg_timezone_names
    where name = value
  ) into is_valid;

  return is_valid;
end;
$$;

create or replace function talkreach.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table talkreach.owner_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  email text not null unique,
  display_name text not null,
  active boolean not null default false,
  mfa_enforced boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint owner_profiles_email_lowercase check (email = lower(email)),
  constraint owner_profiles_display_name_length check (char_length(display_name) between 2 and 120)
);

create table talkreach.service_catalogue (
  service_code text primary key,
  label text not null,
  is_combined_package boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint service_catalogue_code_check check (service_code in (
    'personal-branding-strategy',
    'profile-management',
    'medical-content-scripting',
    'video-production-design',
    'social-media-management-analytics',
    'complete-digital-management'
  )),
  constraint service_catalogue_label_length check (char_length(label) between 2 and 120)
);

create table talkreach.enquiries (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique,
  enquiry_type talkreach.enquiry_type not null,
  full_name text not null,
  professional_role text not null,
  email text not null,
  phone_e164 text not null,
  clinic_name text,
  city text,
  social_profile_url text,
  requirements text not null,
  source text not null,
  privacy_acknowledged boolean not null default false,
  privacy_acknowledged_at timestamptz not null,
  idempotency_key text not null unique,
  payload_fingerprint text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_public_reference_format check (public_reference ~ '^ENQ-[0-9A-F]{12}$'),
  constraint enquiries_full_name_length check (char_length(full_name) between 2 and 120),
  constraint enquiries_role_length check (char_length(professional_role) between 2 and 120),
  constraint enquiries_email_format check (email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  constraint enquiries_phone_format check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  constraint enquiries_requirements_length check (char_length(requirements) between 10 and 5000),
  constraint enquiries_source_check check (source in (
    'homepage',
    'services_page',
    'process_page',
    'contact_page',
    'direct_contact'
  )),
  constraint enquiries_privacy_acknowledged check (privacy_acknowledged is true),
  constraint enquiries_social_url_check check (
    social_profile_url is null or social_profile_url ~ '^https?://'
  ),
  constraint enquiries_fingerprint_check check (payload_fingerprint ~ '^[0-9a-f]{64}$')
);

create table talkreach.enquiry_services (
  enquiry_id uuid not null references talkreach.enquiries(id) on delete cascade,
  service_code text not null references talkreach.service_catalogue(service_code),
  created_at timestamptz not null default now(),
  primary key (enquiry_id, service_code)
);

create table talkreach.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique,
  enquiry_id uuid not null unique references talkreach.enquiries(id) on delete cascade,
  requested_owner_local_date date not null,
  requested_owner_local_time time not null,
  owner_timezone text not null default 'Asia/Kolkata',
  client_timezone text not null,
  requested_client_local_date date not null,
  requested_client_local_time time not null,
  requested_start_utc timestamptz not null,
  requested_end_utc timestamptz not null,
  requested_occupied_until_utc timestamptz not null,
  confirmed_start_utc timestamptz,
  confirmed_end_utc timestamptz,
  duration_minutes integer not null default 30,
  buffer_minutes integer not null default 5,
  meeting_mode text not null default 'google_meet',
  business_status talkreach.consultation_status not null default 'pending_approval',
  calendar_status talkreach.calendar_sync_status not null default 'not_required',
  meet_status talkreach.meet_generation_status not null default 'not_generated',
  google_calendar_event_id text,
  google_meet_url text,
  approved_at timestamptz,
  approved_by uuid references talkreach.owner_profiles(id),
  reservation_release_requested boolean not null default false,
  version integer not null default 1,
  rescheduled_from uuid references talkreach.consultation_requests(id),
  reschedule_reason text,
  cancelled_at timestamptz,
  cancellation_reason text,
  completed_at timestamptz,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultation_requests_public_reference_format check (public_reference ~ '^CON-[0-9A-F]{12}$'),
  constraint consultation_requests_owner_timezone_check check (owner_timezone = 'Asia/Kolkata'),
  constraint consultation_requests_client_timezone_check check (
    talkreach.is_valid_iana_timezone(client_timezone)
  ),
  constraint consultation_requests_meeting_mode_check check (meeting_mode = 'google_meet'),
  constraint consultation_requests_duration_check check (duration_minutes between 1 and 480),
  constraint consultation_requests_buffer_check check (buffer_minutes between 0 and 240),
  constraint consultation_requests_version_check check (version > 0),
  constraint consultation_requests_requested_range_check check (
    requested_end_utc = requested_start_utc + (duration_minutes * interval '1 minute') and
    requested_occupied_until_utc = requested_end_utc + (buffer_minutes * interval '1 minute')
  ),
  constraint consultation_requests_owner_local_consistency_check check (
    requested_owner_local_date = (requested_start_utc at time zone owner_timezone)::date and
    requested_owner_local_time = date_trunc('minute', requested_start_utc at time zone owner_timezone)::time
  ),
  constraint consultation_requests_client_local_consistency_check check (
    requested_client_local_date = (requested_start_utc at time zone client_timezone)::date and
    requested_client_local_time = date_trunc('minute', requested_start_utc at time zone client_timezone)::time
  ),
  constraint consultation_requests_confirmed_pair_check check (
    (confirmed_start_utc is null and confirmed_end_utc is null) or
    (confirmed_start_utc is not null and confirmed_end_utc is not null and
     confirmed_end_utc = confirmed_start_utc + (duration_minutes * interval '1 minute'))
  ),
  constraint consultation_requests_meet_url_check check (
    google_meet_url is null or google_meet_url ~ '^https://([a-z0-9-]+\.)?meet\.google\.com/.+'
  ),
  constraint consultation_requests_approval_pair_check check (
    (approved_at is null and approved_by is null) or
    (approved_at is not null and approved_by is not null)
  ),
  constraint consultation_requests_confirmed_integrity_check check (
    business_status <> 'confirmed' or (
      confirmed_start_utc is not null and
      confirmed_end_utc is not null and
      approved_at is not null and
      approved_by is not null and
      calendar_status = 'synced' and
      nullif(btrim(google_calendar_event_id), '') is not null and
      meet_status = 'generated' and
      nullif(btrim(google_meet_url), '') is not null
    )
  ),
  constraint consultation_requests_cancellation_pair_check check (
    (cancelled_at is null and cancellation_reason is null) or
    (cancelled_at is not null)
  )
);

create table talkreach.booking_availability_settings (
  singleton boolean primary key default true check (singleton),
  working_days integer[] not null default '{}'::integer[],
  appointment_start_local time,
  appointment_end_local time,
  slot_interval_minutes integer not null default 30,
  duration_minutes integer not null default 30,
  buffer_minutes integer not null default 5,
  min_lead_minutes integer not null default 1440,
  booking_horizon_days integer not null default 30,
  owner_timezone text not null default 'Asia/Kolkata',
  client_timezone_fallback text not null default 'Asia/Kolkata',
  booking_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_availability_working_days_check check (
    working_days <@ array[0, 1, 2, 3, 4, 5, 6]::integer[]
  ),
  constraint booking_availability_slot_interval_check check (
    slot_interval_minutes between 5 and 480
  ),
  constraint booking_availability_duration_check check (
    duration_minutes between 1 and 480
  ),
  constraint booking_availability_buffer_check check (
    buffer_minutes between 0 and 240
  ),
  constraint booking_availability_lead_check check (min_lead_minutes >= 0),
  constraint booking_availability_horizon_check check (
    booking_horizon_days between 1 and 365
  ),
  constraint booking_availability_owner_timezone_check check (owner_timezone = 'Asia/Kolkata'),
  constraint booking_availability_client_timezone_fallback_check check (
    client_timezone_fallback = 'Asia/Kolkata' and
    talkreach.is_valid_iana_timezone(client_timezone_fallback)
  ),
  constraint booking_appointment_window_check check (
    (appointment_start_local is null and appointment_end_local is null) or
    (appointment_start_local is not null and appointment_end_local is not null and appointment_end_local > appointment_start_local)
  )
);

create table talkreach.availability_overrides (
  id uuid primary key default gen_random_uuid(),
  kind talkreach.override_kind not null,
  override_date date not null,
  owner_timezone text not null default 'Asia/Kolkata',
  is_available boolean not null,
  start_local time,
  end_local time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, override_date),
  constraint availability_overrides_owner_timezone_check check (owner_timezone = 'Asia/Kolkata'),
  constraint availability_overrides_time_pair_check check (
    (start_local is null and end_local is null) or
    (start_local is not null and end_local is not null and end_local > start_local)
  )
);

create table talkreach.consultation_reservations (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references talkreach.consultation_requests(id) on delete cascade,
  kind talkreach.reservation_kind not null default 'original',
  status talkreach.consultation_status not null,
  occupied_from_utc timestamptz not null,
  occupied_until_utc timestamptz not null,
  active boolean not null default true,
  released_at timestamptz,
  release_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultation_reservations_consultation_kind_key unique (consultation_id, kind),
  constraint consultation_reservations_status_check check (
    status in ('approval_processing', 'confirmed', 'reschedule_proposed')
  ),
  constraint consultation_reservations_kind_status_check check (
    (kind = 'original' and status in ('approval_processing', 'confirmed')) or
    (kind = 'replacement' and status = 'reschedule_proposed')
  ),
  constraint consultation_reservations_range_check check (
    occupied_until_utc > occupied_from_utc
  ),
  constraint consultation_reservations_release_pair_check check (
    (active is true and released_at is null and release_reason is null) or
    (kind = 'replacement' and active is false) or
    (active is false and released_at is not null)
  ),
  constraint consultation_reservations_no_overlap
    exclude using gist (
      tstzrange(occupied_from_utc, occupied_until_utc, '[)') with &&
    )
    where (active)
);

create or replace function talkreach.sync_consultation_reservation()
returns trigger
language plpgsql
as $$
declare
  effective_start timestamptz;
  effective_end timestamptz;
begin
  if new.reservation_release_requested then
    update talkreach.consultation_reservations
      set active = false,
          released_at = now(),
          release_reason = new.business_status::text,
          updated_at = now()
      where consultation_id = new.id
        and active is true;

    return new;
  end if;

  effective_start := coalesce(new.confirmed_start_utc, new.requested_start_utc);
  effective_end := effective_start + ((new.duration_minutes + new.buffer_minutes) * interval '1 minute');

  if new.business_status in ('approval_processing', 'confirmed') then
    insert into talkreach.consultation_reservations (
      consultation_id,
      kind,
      status,
      occupied_from_utc,
      occupied_until_utc,
      active
    )
    values (
      new.id,
      'original',
      new.business_status,
      effective_start,
      effective_end,
      true
    )
    on conflict (consultation_id, kind) do update
      set status = excluded.status,
          occupied_from_utc = excluded.occupied_from_utc,
          occupied_until_utc = excluded.occupied_until_utc,
          active = true,
          released_at = null,
          release_reason = null,
          updated_at = now();
  elsif new.business_status = 'reschedule_proposed' then
    insert into talkreach.consultation_reservations (
      consultation_id,
      kind,
      status,
      occupied_from_utc,
      occupied_until_utc,
      active
    )
    values (
      new.id,
      'replacement',
      new.business_status,
      effective_start,
      effective_end,
      false
    )
    on conflict (consultation_id, kind) do update
      set occupied_from_utc = excluded.occupied_from_utc,
          occupied_until_utc = excluded.occupied_until_utc,
          active = false,
          updated_at = now();
  end if;

  return new;
end;
$$;

create trigger trg_consultation_requests_reservation
after insert or update of business_status, requested_start_utc, requested_end_utc, confirmed_start_utc, duration_minutes, buffer_minutes, reservation_release_requested
on talkreach.consultation_requests
for each row execute function talkreach.sync_consultation_reservation();

create or replace function talkreach.enforce_consultation_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.business_status is distinct from old.business_status and not (
    (old.business_status = 'pending_approval' and new.business_status in ('approval_processing', 'declined', 'cancelled', 'expired')) or
    (old.business_status = 'approval_processing' and new.business_status in ('pending_approval', 'confirmed', 'reschedule_proposed', 'declined', 'cancelled')) or
    (old.business_status = 'confirmed' and new.business_status in ('reschedule_proposed', 'cancelled', 'completed')) or
    (old.business_status = 'reschedule_proposed' and new.business_status in ('confirmed', 'pending_approval', 'declined', 'cancelled'))
  ) then
    raise exception using
      errcode = '23514',
      message = format('Invalid consultation transition: %s -> %s', old.business_status, new.business_status);
  end if;

  return new;
end;
$$;

create trigger trg_consultation_requests_status_transition
before update of business_status on talkreach.consultation_requests
for each row execute function talkreach.enforce_consultation_status_transition();

create table talkreach.review_tokens (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references talkreach.consultation_requests(id) on delete cascade,
  purpose talkreach.review_token_purpose not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint review_tokens_hash_check check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint review_tokens_expiry_check check (expires_at > created_at)
);

create table talkreach.approval_actions (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references talkreach.consultation_requests(id) on delete cascade,
  actor_owner_id uuid not null references talkreach.owner_profiles(id),
  action talkreach.approval_action not null,
  idempotency_key text not null unique,
  decision_note text,
  proposed_local_date date,
  proposed_local_time time,
  created_at timestamptz not null default now(),
  constraint approval_actions_proposal_check check (
    action not in ('propose_alternative', 'reschedule') or
    (proposed_local_date is not null and proposed_local_time is not null)
  )
);

create table talkreach.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  operation_type text not null,
  enquiry_id uuid references talkreach.enquiries(id) on delete cascade,
  consultation_id uuid references talkreach.consultation_requests(id) on delete cascade,
  recipient_email text not null,
  idempotency_key text not null unique,
  status talkreach.operation_status not null default 'pending',
  attempt_count integer not null default 0,
  next_retry_at timestamptz,
  provider_message_id text,
  sanitised_error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint notification_deliveries_operation_check check (
    operation_type in (
      'owner_enquiry',
      'client_acknowledgement',
      'approval_confirmation',
      'alternative_proposal',
      'reschedule_notice',
      'cancellation_notice'
    )
  ),
  constraint notification_deliveries_attempt_check check (attempt_count >= 0),
  constraint notification_deliveries_email_check check (
    recipient_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  )
);

create table talkreach.calendar_operations (
  id uuid primary key default gen_random_uuid(),
  operation_type text not null,
  consultation_id uuid not null references talkreach.consultation_requests(id) on delete cascade,
  client_event_id uuid not null unique default gen_random_uuid(),
  idempotency_key text not null unique,
  status talkreach.operation_status not null default 'pending',
  attempt_count integer not null default 0,
  next_retry_at timestamptz,
  provider_event_id text,
  meet_url text,
  sanitised_error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint calendar_operations_operation_check check (
    operation_type in ('create', 'update', 'cancel')
  ),
  constraint calendar_operations_attempt_check check (attempt_count >= 0),
  constraint calendar_operations_meet_url_check check (
    meet_url is null or meet_url ~ '^https://([a-z0-9-]+\.)?meet\.google\.com/.+'
  )
);

create table talkreach.audit_logs (
  id bigint generated always as identity primary key,
  actor_type text not null,
  actor_owner_id uuid references talkreach.owner_profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_logs_actor_type_check check (
    actor_type in ('system', 'owner', 'service')
  ),
  constraint audit_logs_action_length check (char_length(action) between 2 and 120),
  constraint audit_logs_entity_type_length check (char_length(entity_type) between 2 and 120),
  constraint audit_logs_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create trigger trg_owner_profiles_updated_at
before update on talkreach.owner_profiles
for each row execute function talkreach.set_updated_at();

create trigger trg_enquiries_updated_at
before update on talkreach.enquiries
for each row execute function talkreach.set_updated_at();

create trigger trg_consultation_requests_updated_at
before update on talkreach.consultation_requests
for each row execute function talkreach.set_updated_at();

create trigger trg_booking_availability_settings_updated_at
before update on talkreach.booking_availability_settings
for each row execute function talkreach.set_updated_at();

create trigger trg_availability_overrides_updated_at
before update on talkreach.availability_overrides
for each row execute function talkreach.set_updated_at();

create trigger trg_consultation_reservations_updated_at
before update on talkreach.consultation_reservations
for each row execute function talkreach.set_updated_at();

create index enquiries_created_at_idx on talkreach.enquiries (created_at desc);
create index enquiries_type_idx on talkreach.enquiries (enquiry_type);
create index consultation_requests_status_idx on talkreach.consultation_requests (business_status);
create index consultation_requests_start_idx on talkreach.consultation_requests (requested_start_utc);
create index consultation_reservations_active_idx on talkreach.consultation_reservations (active);
create index review_tokens_consultation_idx on talkreach.review_tokens (consultation_id);
create index approval_actions_consultation_idx on talkreach.approval_actions (consultation_id);
create index notification_deliveries_status_idx on talkreach.notification_deliveries (status);
create index calendar_operations_status_idx on talkreach.calendar_operations (status);
create index audit_logs_created_at_idx on talkreach.audit_logs (created_at desc);
