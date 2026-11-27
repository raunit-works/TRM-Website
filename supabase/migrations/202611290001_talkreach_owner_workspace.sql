alter table talkreach.consultation_requests
  add column if not exists proposed_start_utc timestamptz,
  add column if not exists proposed_end_utc timestamptz,
  add column if not exists proposed_occupied_until_utc timestamptz,
  add column if not exists proposed_owner_local_date date,
  add column if not exists proposed_owner_local_time time,
  add column if not exists proposed_client_local_date date,
  add column if not exists proposed_client_local_time time,
  add column if not exists availability_verification jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'talkreach.consultation_requests'::pg_catalog.regclass
      and conname = 'consultation_requests_proposed_range_check'
  ) then
    alter table talkreach.consultation_requests
      add constraint consultation_requests_proposed_range_check check (
        (
          proposed_start_utc is null and
          proposed_end_utc is null and
          proposed_occupied_until_utc is null
        ) or (
          proposed_start_utc is not null and
          proposed_end_utc is not null and
          proposed_occupied_until_utc is not null and
          proposed_end_utc = proposed_start_utc + (duration_minutes * interval '1 minute') and
          proposed_occupied_until_utc = proposed_end_utc + (buffer_minutes * interval '1 minute')
        )
      );
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'talkreach.consultation_requests'::pg_catalog.regclass
      and conname = 'consultation_requests_proposed_local_check'
  ) then
    alter table talkreach.consultation_requests
      add constraint consultation_requests_proposed_local_check check (
        (
          proposed_owner_local_date is null and
          proposed_owner_local_time is null and
          proposed_client_local_date is null and
          proposed_client_local_time is null
        ) or (
          proposed_owner_local_date is not null and
          proposed_owner_local_time is not null and
          proposed_client_local_date is not null and
          proposed_client_local_time is not null and
          proposed_owner_local_date = (proposed_start_utc at time zone owner_timezone)::date and
          proposed_owner_local_time = date_trunc('minute', proposed_start_utc at time zone owner_timezone)::time and
          proposed_client_local_date = (proposed_start_utc at time zone client_timezone)::date and
          proposed_client_local_time = date_trunc('minute', proposed_start_utc at time zone client_timezone)::time
        )
      );
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'talkreach.consultation_requests'::pg_catalog.regclass
      and conname = 'consultation_requests_availability_verification_check'
  ) then
    alter table talkreach.consultation_requests
      add constraint consultation_requests_availability_verification_check
      check (jsonb_typeof(availability_verification) = 'object');
  end if;
end $$;

create table if not exists talkreach.owner_private_notes (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references talkreach.consultation_requests(id) on delete cascade,
  actor_owner_id uuid not null references talkreach.owner_profiles(id),
  note text not null,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  constraint owner_private_notes_note_length check (char_length(btrim(note)) between 1 and 2000),
  constraint owner_private_notes_idempotency_check check (
    idempotency_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
);

alter table talkreach.owner_private_notes enable row level security;
alter table talkreach.owner_private_notes force row level security;

revoke all on talkreach.owner_private_notes from public, anon, authenticated;
grant all on talkreach.owner_private_notes to service_role;
grant select on talkreach.owner_private_notes to authenticated;

drop policy if exists owner_private_notes_owner_select on talkreach.owner_private_notes;
create policy owner_private_notes_owner_select
on talkreach.owner_private_notes
for select
to authenticated
using (talkreach.is_allowlisted_owner());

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

  if new.business_status in ('approval_processing', 'confirmed') then
    effective_start := coalesce(new.confirmed_start_utc, new.requested_start_utc);
    effective_end := effective_start + ((new.duration_minutes + new.buffer_minutes) * interval '1 minute');
  else
    effective_start := coalesce(new.proposed_start_utc, new.confirmed_start_utc, new.requested_start_utc);
    effective_end := effective_start + ((new.duration_minutes + new.buffer_minutes) * interval '1 minute');
  end if;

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

create or replace function talkreach.enforce_audit_logs_append_only()
returns trigger
language plpgsql
as $$
begin
  raise exception using
    errcode = '42501',
    message = 'audit logs are append-only';
end;
$$;

drop trigger if exists trg_audit_logs_append_only on talkreach.audit_logs;
create trigger trg_audit_logs_append_only
before update or delete on talkreach.audit_logs
for each row execute function talkreach.enforce_audit_logs_append_only();

create or replace function talkreach.assert_owner_aal2(
  p_expected_email text default 'talkreachmedia@gmail.com'
)
returns uuid
language plpgsql
stable
security definer
set search_path = pg_catalog, talkreach
set row_security = off
as $$
declare
  v_claims jsonb;
  v_auth_user uuid;
  v_owner_id uuid;
begin
  v_claims := auth.jwt();
  v_auth_user := nullif(v_claims ->> 'sub', '')::uuid;

  if v_auth_user is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  if coalesce(v_claims ->> 'aal', '') <> 'aal2' then
    raise exception using errcode = '42501', message = 'mfa_required';
  end if;
  if coalesce(v_claims ->> 'email_verified', '') <> 'true' then
    raise exception using errcode = '42501', message = 'email_not_verified';
  end if;
  if coalesce(v_claims ->> 'email', '') <> lower(p_expected_email) then
    raise exception using errcode = '42501', message = 'owner_forbidden';
  end if;

  select id into v_owner_id
  from talkreach.owner_profiles
  where auth_user_id = v_auth_user
    and active is true
    and mfa_enforced is true
    and email = lower(p_expected_email);

  if v_owner_id is null then
    raise exception using errcode = '42501', message = 'owner_forbidden';
  end if;

  return v_owner_id;
end;
$$;

create or replace function talkreach.owner_record_availability_check(
  p_public_reference text,
  p_status text,
  p_checked_at timestamptz,
  p_source text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_owner_id uuid := talkreach.assert_owner_aal2();
  v_consultation_id uuid;
begin
  if coalesce(p_status, '') not in ('clear', 'busy', 'error') then
    raise exception using errcode = '22023', message = 'invalid_availability_status';
  end if;
  if p_checked_at is null then
    raise exception using errcode = '22023', message = 'missing_checked_at';
  end if;

  update talkreach.consultation_requests
    set availability_verification = pg_catalog.jsonb_build_object(
      'status', p_status,
      'checked_at', pg_catalog.to_char(p_checked_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'source', left(coalesce(p_source, ''), 80)
    ),
    updated_at = now()
  where public_reference = p_public_reference
  returning id into v_consultation_id;

  if v_consultation_id is null then
    raise exception using errcode = 'P0002', message = 'consultation_not_found';
  end if;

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
    'owner_availability_check',
    'consultation_request',
    v_consultation_id,
    pg_catalog.jsonb_build_object(
      'availability_status', p_status,
      'source', left(coalesce(p_source, ''), 80)
    )
  );

  return pg_catalog.jsonb_build_object(
    'status', 'recorded',
    'availability_status', p_status
  );
end;
$$;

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

    if v_checked_at < now() - interval '15 minutes' then
      raise exception using errcode = '23514', message = 'calendar_verification_stale';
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

create or replace function talkreach.owner_record_note(
  p_public_reference text,
  p_note text,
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
  v_consultation_id uuid;
begin
  if coalesce(p_idempotency_key, '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception using errcode = '22023', message = 'invalid_idempotency_key';
  end if;
  if p_correlation_id is null then
    raise exception using errcode = '22023', message = 'missing_correlation_id';
  end if;
  if char_length(btrim(coalesce(p_note, ''))) not between 1 and 2000 then
    raise exception using errcode = '22023', message = 'invalid_note';
  end if;

  select id into v_consultation_id
  from talkreach.consultation_requests
  where public_reference = p_public_reference;

  if v_consultation_id is null then
    raise exception using errcode = 'P0002', message = 'consultation_not_found';
  end if;

  insert into talkreach.owner_private_notes (
    consultation_id,
    actor_owner_id,
    note,
    idempotency_key
  )
  values (
    v_consultation_id,
    v_owner_id,
    btrim(p_note),
    p_idempotency_key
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
    'owner_private_note_added',
    'consultation_request',
    v_consultation_id,
    pg_catalog.jsonb_build_object(
      'correlation_id', p_correlation_id::text,
      'outcome', 'recorded'
    )
  );

  return pg_catalog.jsonb_build_object(
    'status', 'recorded',
    'public_reference', p_public_reference
  );
end;
$$;

revoke all on function talkreach.assert_owner_aal2(text) from public, anon, authenticated;
revoke all on function talkreach.owner_record_availability_check(text, text, timestamptz, text) from public, anon;
revoke all on function talkreach.owner_decide_consultation(text, talkreach.approval_action, text, date, time, text, uuid) from public, anon;
revoke all on function talkreach.owner_record_note(text, text, text, uuid) from public, anon;

grant execute on function talkreach.owner_record_availability_check(text, text, timestamptz, text) to authenticated;
grant execute on function talkreach.owner_decide_consultation(text, talkreach.approval_action, text, date, time, text, uuid) to authenticated;
grant execute on function talkreach.owner_record_note(text, text, text, uuid) to authenticated;
