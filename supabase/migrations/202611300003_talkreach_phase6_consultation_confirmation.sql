alter table talkreach.consultation_requests
  add column if not exists confirmed_owner_local_date date,
  add column if not exists confirmed_owner_local_time time,
  add column if not exists confirmed_client_local_date date,
  add column if not exists confirmed_client_local_time time;

create or replace function talkreach.owner_mark_calendar_operation_state(
  p_client_event_id uuid,
  p_status text,
  p_sanitised_error_code text,
  p_provider_event_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
set row_security = off
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_operation talkreach.calendar_operations%rowtype;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'server_operation_required';
  end if;
  if p_client_event_id is null then
    raise exception using errcode = '22023', message = 'invalid_client_event_id';
  end if;
  if coalesce(p_status, '') not in ('pending', 'processing', 'failed', 'ambiguous', 'cancelled') then
    raise exception using errcode = '22023', message = 'invalid_operation_status';
  end if;
  if p_sanitised_error_code is not null and (
    length(p_sanitised_error_code) > 80
    or p_sanitised_error_code !~ '^[a-z0-9_]+$'
  ) then
    raise exception using errcode = '22023', message = 'invalid_error_code';
  end if;
  if p_provider_event_id is not null and (
    length(p_provider_event_id) not between 5 and 1024
    or p_provider_event_id !~ '^[0-9a-v]+$'
  ) then
    raise exception using errcode = '22023', message = 'invalid_provider_event_id';
  end if;

  select * into v_operation
  from talkreach.calendar_operations
  where client_event_id = p_client_event_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'calendar_operation_not_found';
  end if;

  update talkreach.calendar_operations
    set status = p_status::talkreach.operation_status,
        sanitised_error_code = p_sanitised_error_code,
        provider_event_id = coalesce(p_provider_event_id, provider_event_id),
        attempt_count = case when p_status in ('failed', 'ambiguous') then attempt_count + 1 else attempt_count end,
        next_retry_at = case when p_status = 'ambiguous' then now() + interval '2 minutes' else null end,
        completed_at = case when p_status in ('failed', 'cancelled') then now() else completed_at end
  where id = v_operation.id;

  return pg_catalog.jsonb_build_object(
    'status', 'recorded',
    'client_event_id', p_client_event_id::text,
    'provider_event_id', coalesce(p_provider_event_id, v_operation.provider_event_id),
    'operation_status', p_status
  );
end;
$$;

revoke all on function talkreach.owner_mark_calendar_operation_state(uuid, text, text, text) from public, anon, authenticated;
grant execute on function talkreach.owner_mark_calendar_operation_state(uuid, text, text, text) to service_role;

create or replace function talkreach.owner_confirm_consultation(
  p_public_reference text,
  p_client_event_id uuid,
  p_provider_event_id text,
  p_google_meet_url text,
  p_calendar_start_utc timestamptz,
  p_calendar_end_utc timestamptz,
  p_actor_owner_id uuid,
  p_expected_version integer,
  p_idempotency_key uuid,
  p_correlation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
set row_security = off
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_consultation talkreach.consultation_requests%rowtype;
  v_operation talkreach.calendar_operations%rowtype;
  v_enquiry record;
  v_selected_start timestamptz;
  v_selected_end timestamptz;
  v_selected_occupied timestamptz;
  v_verified_start timestamptz;
  v_notification_key text;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'server_operation_required';
  end if;
  if p_public_reference is null or p_client_event_id is null or p_actor_owner_id is null
    or p_idempotency_key is null or p_correlation_id is null then
    raise exception using errcode = '22023', message = 'missing_confirmation_parameter';
  end if;
  if length(coalesce(p_provider_event_id, '')) not between 5 and 1024
    or p_provider_event_id !~ '^[0-9a-v]+$' then
    raise exception using errcode = '22023', message = 'invalid_provider_event_id';
  end if;
  if coalesce(p_google_meet_url, '') !~ '^https://([a-z0-9-]+\.)?meet\.google\.com/.+' then
    raise exception using errcode = '22023', message = 'invalid_google_registration_result';
  end if;

  select * into v_consultation
  from talkreach.consultation_requests
  where public_reference = p_public_reference
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'consultation_not_found';
  end if;

  if v_consultation.business_status = 'confirmed' then
    if v_consultation.google_calendar_event_id = p_provider_event_id
      and v_consultation.google_meet_url = p_google_meet_url
      and v_consultation.confirmed_start_utc = p_calendar_start_utc
      and v_consultation.confirmed_end_utc = p_calendar_end_utc then
      return pg_catalog.jsonb_build_object(
        'status', 'duplicate',
        'public_reference', p_public_reference,
        'final_confirmation', true
      );
    end if;
    raise exception using errcode = '23514', message = 'consultation_already_confirmed';
  end if;

  if v_consultation.version <> p_expected_version then
    raise exception using errcode = '40001', message = 'stale_operation_version';
  end if;
  if v_consultation.business_status not in ('approval_processing', 'reschedule_proposed') then
    raise exception using errcode = '23514', message = 'invalid_confirmation_transition';
  end if;
  if v_consultation.calendar_status <> 'pending'
    or v_consultation.meet_status <> 'not_generated'
    or v_consultation.confirmed_start_utc is not null
    or v_consultation.confirmed_end_utc is not null
    or v_consultation.google_calendar_event_id is not null
    or v_consultation.google_meet_url is not null then
    raise exception using errcode = '23514', message = 'confirmation_state_invalid';
  end if;
  if v_consultation.approved_by is null
    or v_consultation.approved_by <> p_actor_owner_id
    or v_consultation.approved_at is null then
    raise exception using errcode = '23514', message = 'owner_approval_invalid';
  end if;
  if not exists (
    select 1 from talkreach.owner_profiles
    where id = p_actor_owner_id and active is true
  ) then
    raise exception using errcode = '23514', message = 'owner_inactive';
  end if;

  v_selected_start := coalesce(v_consultation.proposed_start_utc, v_consultation.requested_start_utc);
  v_selected_end := coalesce(v_consultation.proposed_end_utc, v_consultation.requested_end_utc);
  v_selected_occupied := coalesce(
    v_consultation.proposed_occupied_until_utc,
    v_consultation.requested_occupied_until_utc
  );
  if p_calendar_start_utc is distinct from v_selected_start
    or p_calendar_end_utc is distinct from v_selected_end
    or p_calendar_end_utc <= p_calendar_start_utc
    or p_calendar_end_utc - p_calendar_start_utc <> (v_consultation.duration_minutes * interval '1 minute')
    or v_selected_occupied <> p_calendar_end_utc + (v_consultation.buffer_minutes * interval '1 minute') then
    raise exception using errcode = '23514', message = 'confirmation_window_mismatch';
  end if;
  if coalesce(v_consultation.availability_verification ->> 'status', '') <> 'clear'
    or coalesce(v_consultation.availability_verification ->> 'source', '') <> 'owner_workspace_server'
    or coalesce(v_consultation.availability_verification ->> 'operation', '') <> (
      case when v_consultation.business_status = 'reschedule_proposed' then 'propose_alternative' else 'approve' end
    ) then
    raise exception using errcode = '23514', message = 'confirmation_availability_invalid';
  end if;

  begin
    v_verified_start := (v_consultation.availability_verification ->> 'selected_start_utc')::timestamptz;
  exception when others then
    raise exception using errcode = '23514', message = 'confirmation_availability_invalid';
  end;
  if v_verified_start is distinct from v_selected_start then
    raise exception using errcode = '23514', message = 'confirmation_availability_slot_mismatch';
  end if;
  if not exists (
    select 1 from talkreach.consultation_reservations
    where consultation_id = v_consultation.id
      and active is true
      and occupied_from_utc = v_selected_start
      and occupied_until_utc = v_selected_occupied
  ) then
    raise exception using errcode = '23514', message = 'reservation_invalid';
  end if;

  select * into v_operation
  from talkreach.calendar_operations
  where client_event_id = p_client_event_id
    and consultation_id = v_consultation.id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'calendar_operation_not_found';
  end if;
  if v_operation.status not in ('pending', 'processing', 'ambiguous') then
    raise exception using errcode = '23514', message = 'calendar_operation_unavailable';
  end if;
  if coalesce(v_operation.provider_event_id, '') <> p_provider_event_id then
    raise exception using errcode = '22023', message = 'provider_event_id_mismatch';
  end if;

  select id, email, public_reference into v_enquiry
  from talkreach.enquiries
  where id = v_consultation.enquiry_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'enquiry_not_found';
  end if;

  update talkreach.calendar_operations
    set status = 'succeeded',
        provider_event_id = p_provider_event_id,
        meet_url = p_google_meet_url,
        sanitised_error_code = null,
        completed_at = now()
  where id = v_operation.id;

  update talkreach.consultation_requests
    set business_status = 'confirmed',
        confirmed_start_utc = p_calendar_start_utc,
        confirmed_end_utc = p_calendar_end_utc,
        confirmed_owner_local_date = (p_calendar_start_utc at time zone v_consultation.owner_timezone)::date,
        confirmed_owner_local_time = to_char(p_calendar_start_utc at time zone v_consultation.owner_timezone, 'HH24:MI')::time,
        confirmed_client_local_date = (p_calendar_start_utc at time zone v_consultation.client_timezone)::date,
        confirmed_client_local_time = to_char(p_calendar_start_utc at time zone v_consultation.client_timezone, 'HH24:MI')::time,
        calendar_status = 'synced',
        meet_status = 'generated',
        google_calendar_event_id = p_provider_event_id,
        google_meet_url = p_google_meet_url,
        version = version + 1,
        updated_at = now()
  where id = v_consultation.id;

  v_notification_key := 'notification_client_confirmed_' || lower(v_enquiry.public_reference);
  insert into talkreach.notification_deliveries (
    operation_type,
    enquiry_id,
    consultation_id,
    recipient_email,
    idempotency_key,
    template_key,
    provider_name
  )
  values (
    'approval_confirmation',
    v_enquiry.id,
    v_consultation.id,
    v_enquiry.email,
    v_notification_key,
    'client-confirmed-consultation',
    'gmail'
  )
  on conflict (idempotency_key) do nothing;

  insert into talkreach.audit_logs (
    actor_type,
    actor_owner_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  values (
    'service',
    p_actor_owner_id,
    'owner_consultation_confirmed',
    'consultation_request',
    v_consultation.id,
    pg_catalog.jsonb_build_object(
      'public_reference', p_public_reference,
      'provider_event_id', p_provider_event_id,
      'meet_status', 'generated',
      'final_confirmation', true,
      'idempotency_key', p_idempotency_key::text,
      'correlation_id', p_correlation_id::text
    )
  );

  return pg_catalog.jsonb_build_object(
    'status', 'confirmed',
    'public_reference', p_public_reference,
    'final_confirmation', true,
    'calendar_status', 'synced',
    'meet_status', 'generated'
  );
end;
$$;

revoke all on function talkreach.owner_confirm_consultation(text, uuid, text, text, timestamptz, timestamptz, uuid, integer, uuid, uuid) from public, anon, authenticated;
grant execute on function talkreach.owner_confirm_consultation(text, uuid, text, text, timestamptz, timestamptz, uuid, integer, uuid, uuid) to service_role;
