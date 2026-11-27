revoke all on function talkreach.owner_record_availability_check(text, text, timestamptz, text) from public, anon, authenticated, service_role;

create or replace function talkreach.owner_record_server_availability_check(
  p_public_reference text,
  p_operation text,
  p_selected_start_utc timestamptz,
  p_status text,
  p_checked_at timestamptz,
  p_source text,
  p_owner_auth_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
set row_security = off
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_owner_id uuid;
  v_consultation_id uuid;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'server_operation_required';
  end if;
  if coalesce(p_operation, '') not in ('approve', 'propose_alternative') then
    raise exception using errcode = '22023', message = 'invalid_availability_operation';
  end if;
  if coalesce(p_status, '') not in ('clear', 'busy', 'error') then
    raise exception using errcode = '22023', message = 'invalid_availability_status';
  end if;
  if coalesce(p_source, '') <> 'owner_workspace_server' then
    raise exception using errcode = '22023', message = 'invalid_availability_source';
  end if;
  if p_selected_start_utc is null then
    raise exception using errcode = '22023', message = 'missing_selected_start';
  end if;
  if p_checked_at is null
    or p_checked_at < now() - interval '15 minutes'
    or p_checked_at > now() + interval '2 minutes' then
    raise exception using errcode = '22023', message = 'invalid_checked_at';
  end if;

  select id into v_owner_id
  from talkreach.owner_profiles
  where auth_user_id = p_owner_auth_user_id
    and email = 'talkreachmedia@gmail.com'
    and active is true
    and mfa_enforced is true;

  if v_owner_id is null then
    raise exception using errcode = '42501', message = 'owner_forbidden';
  end if;

  select id into v_consultation_id
  from talkreach.consultation_requests
  where public_reference = p_public_reference
  for update;

  if v_consultation_id is null then
    raise exception using errcode = 'P0002', message = 'consultation_not_found';
  end if;

  update talkreach.consultation_requests
    set availability_verification = pg_catalog.jsonb_build_object(
      'status', p_status,
      'checked_at', pg_catalog.to_char(p_checked_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'selected_start_utc', pg_catalog.to_char(p_selected_start_utc at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'operation', p_operation,
      'source', p_source,
      'actor_owner_id', v_owner_id
    ),
    updated_at = now()
  where id = v_consultation_id;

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
    v_owner_id,
    'owner_server_availability_check',
    'consultation_request',
    v_consultation_id,
    pg_catalog.jsonb_build_object(
      'availability_status', p_status,
      'operation', p_operation,
      'source', p_source
    )
  );

  return pg_catalog.jsonb_build_object(
    'status', 'recorded',
    'availability_status', p_status,
    'operation', p_operation
  );
end;
$$;

revoke all on function talkreach.owner_record_server_availability_check(text, text, timestamptz, text, timestamptz, text, uuid) from public, anon, authenticated;
grant execute on function talkreach.owner_record_server_availability_check(text, text, timestamptz, text, timestamptz, text, uuid) to service_role;

create or replace function talkreach.owner_decide_consultation(
  p_public_reference text,
  p_action talkreach.approval_action,
  p_note text,
  p_proposed_owner_local_date date,
  p_proposed_owner_local_time time,
  p_idempotency_key text,
  p_correlation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_owner_id uuid := talkreach.assert_owner_aal2();
  v_consultation talkreach.consultation_requests%rowtype;
  v_settings talkreach.booking_availability_settings%rowtype;
  v_from talkreach.consultation_status;
  v_to talkreach.consultation_status;
  v_start timestamptz;
  v_end timestamptz;
  v_occupied timestamptz;
  v_owner_date date;
  v_owner_time time;
  v_client_date date;
  v_client_time time;
  v_weekday integer;
  v_owner_minutes integer;
  v_window_start_minutes integer;
  v_window_end_minutes integer;
  v_checked_at_text text;
  v_checked_at timestamptz;
  v_result_status text;
  v_verification_source text;
  v_verification_operation text;
  v_verification_start text;
begin
  if coalesce(p_idempotency_key, '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception using errcode = '22023', message = 'invalid_idempotency_key';
  end if;
  if p_correlation_id is null then
    raise exception using errcode = '22023', message = 'missing_correlation_id';
  end if;

  if exists (
    select 1 from talkreach.approval_actions
    where idempotency_key = p_idempotency_key
  ) then
    return pg_catalog.jsonb_build_object(
      'status', 'duplicate',
      'public_reference', p_public_reference,
      'final_confirmation', false
    );
  end if;

  select * into v_consultation
  from talkreach.consultation_requests
  where public_reference = p_public_reference
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'consultation_not_found';
  end if;

  v_from := v_consultation.business_status;
  v_result_status := 'applied';

  if p_action = 'approve' then
    if v_from <> 'pending_approval' then
      raise exception using errcode = '23514', message = 'invalid_transition';
    end if;
    v_to := 'approval_processing';
    v_start := v_consultation.requested_start_utc;
    v_end := v_consultation.requested_end_utc;
    v_occupied := v_consultation.requested_occupied_until_utc;
  elsif p_action = 'decline' then
    if v_from not in ('pending_approval', 'approval_processing', 'reschedule_proposed') then
      raise exception using errcode = '23514', message = 'invalid_transition';
    end if;
    v_to := 'declined';
  elsif p_action = 'propose_alternative' then
    if v_from not in ('pending_approval', 'approval_processing') then
      raise exception using errcode = '23514', message = 'invalid_transition';
    end if;
    if p_proposed_owner_local_date is null or p_proposed_owner_local_time is null then
      raise exception using errcode = '22023', message = 'missing_proposed_time';
    end if;
    v_to := 'reschedule_proposed';
    v_start := (p_proposed_owner_local_date + p_proposed_owner_local_time) at time zone 'Asia/Kolkata';
    v_end := v_start + (v_consultation.duration_minutes * interval '1 minute');
    v_occupied := v_end + (v_consultation.buffer_minutes * interval '1 minute');
  else
    raise exception using errcode = '22023', message = 'unsupported_action';
  end if;

  if p_action in ('approve', 'propose_alternative') then
    if coalesce(v_consultation.availability_verification ->> 'status', '') <> 'clear' then
      raise exception using errcode = '23514', message = 'calendar_verification_missing';
    end if;

    v_checked_at_text := v_consultation.availability_verification ->> 'checked_at';
    if v_checked_at_text is null then
      raise exception using errcode = '23514', message = 'calendar_verification_missing';
    end if;

    begin
      v_checked_at := v_checked_at_text::timestamptz;
    exception when others then
      raise exception using errcode = '23514', message = 'calendar_verification_missing';
    end;

    if v_checked_at < now() - interval '15 minutes'
      or v_checked_at > now() + interval '2 minutes' then
      raise exception using errcode = '23514', message = 'calendar_verification_stale';
    end if;

    v_verification_source := v_consultation.availability_verification ->> 'source';
    if coalesce(v_verification_source, '') <> 'owner_workspace_server' then
      raise exception using errcode = '23514', message = 'calendar_verification_untrusted';
    end if;

    v_verification_operation := v_consultation.availability_verification ->> 'operation';
    if coalesce(v_verification_operation, '') <> p_action::text then
      raise exception using errcode = '23514', message = 'calendar_verification_operation_mismatch';
    end if;

    v_verification_start := v_consultation.availability_verification ->> 'selected_start_utc';
    if coalesce(v_verification_start, '') <> pg_catalog.to_char(v_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') then
      raise exception using errcode = '23514', message = 'calendar_verification_slot_mismatch';
    end if;

    select * into v_settings
    from talkreach.booking_availability_settings
    where singleton is true;

    if not found or coalesce(array_length(v_settings.working_days, 1), 0) = 0
      or v_settings.appointment_start_local is null
      or v_settings.appointment_end_local is null
      or v_settings.duration_minutes <= 0
      or v_settings.buffer_minutes < 0
      or v_settings.slot_interval_minutes <= 0
      or v_settings.min_lead_minutes < 0
      or v_settings.booking_horizon_days <= 0 then
      raise exception using errcode = '23514', message = 'owner_availability_missing';
    end if;

    v_owner_date := (v_start at time zone 'Asia/Kolkata')::date;
    v_owner_time := date_trunc('minute', v_start at time zone 'Asia/Kolkata')::time;
    v_weekday := extract(dow from v_owner_date)::integer;
    v_owner_minutes := extract(hour from v_owner_time)::integer * 60
      + extract(minute from v_owner_time)::integer;
    v_window_start_minutes := extract(hour from v_settings.appointment_start_local)::integer * 60
      + extract(minute from v_settings.appointment_start_local)::integer;
    v_window_end_minutes := extract(hour from v_settings.appointment_end_local)::integer * 60
      + extract(minute from v_settings.appointment_end_local)::integer;

    if not (v_weekday = any(v_settings.working_days))
      or v_owner_minutes < v_window_start_minutes
      or v_owner_minutes + v_settings.duration_minutes + v_settings.buffer_minutes > v_window_end_minutes then
      raise exception using errcode = '23514', message = 'outside_owner_availability';
    end if;

    if exists (
      select 1 from talkreach.availability_overrides
      where override_date = v_owner_date
        and (
          kind in ('holiday', 'blocked_date')
          or (kind = 'date_override' and is_available is false)
          or (kind = 'date_override' and is_available is true and (
            start_local is null
            or end_local is null
            or v_owner_time < start_local
            or (v_owner_time + ((v_settings.duration_minutes + v_settings.buffer_minutes) * interval '1 minute'))::time > end_local
          ))
        )
    ) then
      raise exception using errcode = '23514', message = 'outside_owner_availability';
    end if;

    if v_start < now() + (v_settings.min_lead_minutes * interval '1 minute')
      or v_start > now() + (v_settings.booking_horizon_days * interval '1 day') then
      raise exception using errcode = '23514', message = 'outside_scheduling_window';
    end if;

    if exists (
      select 1 from talkreach.consultation_reservations r
      where r.active is true
        and r.consultation_id <> v_consultation.id
        and pg_catalog.tstzrange(r.occupied_from_utc, r.occupied_until_utc, '[)')
          && pg_catalog.tstzrange(v_start, v_occupied, '[)')
    ) then
      raise exception using errcode = '23P01', message = 'reservation_conflict';
    end if;
  end if;

  if p_action = 'propose_alternative' and v_from = 'pending_approval' then
    update talkreach.consultation_requests
      set business_status = 'approval_processing',
          updated_at = now()
    where id = v_consultation.id;
  end if;

  v_client_date := (v_start at time zone v_consultation.client_timezone)::date;
  v_client_time := date_trunc('minute', v_start at time zone v_consultation.client_timezone)::time;

  update talkreach.consultation_requests
    set business_status = v_to,
        approved_at = case when p_action = 'approve' then now() else approved_at end,
        approved_by = case when p_action = 'approve' then v_owner_id else approved_by end,
        calendar_status = case when p_action in ('approve', 'propose_alternative') then 'pending' else calendar_status end,
        meet_status = case when p_action in ('approve', 'propose_alternative') then 'not_generated' else meet_status end,
        confirmed_start_utc = null,
        confirmed_end_utc = null,
        google_calendar_event_id = null,
        google_meet_url = null,
        proposed_start_utc = case when p_action = 'propose_alternative' then v_start else proposed_start_utc end,
        proposed_end_utc = case when p_action = 'propose_alternative' then v_end else proposed_end_utc end,
        proposed_occupied_until_utc = case when p_action = 'propose_alternative' then v_occupied else proposed_occupied_until_utc end,
        proposed_owner_local_date = case when p_action = 'propose_alternative' then v_owner_date else proposed_owner_local_date end,
        proposed_owner_local_time = case when p_action = 'propose_alternative' then v_owner_time else proposed_owner_local_time end,
        proposed_client_local_date = case when p_action = 'propose_alternative' then v_client_date else proposed_client_local_date end,
        proposed_client_local_time = case when p_action = 'propose_alternative' then v_client_time else proposed_client_local_time end,
        reschedule_reason = case when p_action = 'propose_alternative' then left(coalesce(p_note, ''), 2000) else reschedule_reason end,
        reservation_release_requested = case when p_action = 'decline' then true else false end,
        version = version + 1,
        updated_at = now()
  where id = v_consultation.id;

  insert into talkreach.approval_actions (
    consultation_id,
    actor_owner_id,
    action,
    idempotency_key,
    decision_note,
    proposed_local_date,
    proposed_local_time
  )
  values (
    v_consultation.id,
    v_owner_id,
    p_action,
    p_idempotency_key,
    nullif(left(btrim(coalesce(p_note, '')), 2000), ''),
    case when p_action = 'propose_alternative' then p_proposed_owner_local_date else null end,
    case when p_action = 'propose_alternative' then p_proposed_owner_local_time else null end
  );

  insert into talkreach.audit_logs (
    actor_type,
    actor_owner_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  values (
    'owner',
    v_owner_id,
    'owner_consultation_decision',
    'consultation_request',
    v_consultation.id,
    pg_catalog.jsonb_build_object(
      'action', p_action::text,
      'previous_status', v_from::text,
      'resulting_status', v_to::text,
      'correlation_id', p_correlation_id::text,
      'final_confirmation', false,
      'outcome', v_result_status
    )
  );

  return pg_catalog.jsonb_build_object(
    'status', v_result_status,
    'public_reference', p_public_reference,
    'previous_status', v_from::text,
    'current_status', v_to::text,
    'final_confirmation', false
  );
end;
$$;
