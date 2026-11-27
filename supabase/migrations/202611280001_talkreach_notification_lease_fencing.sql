-- Phase 4 forward-only notification lease fencing. No existing migration is modified.
-- Adds per-claim tokens, a pre-send phase marker, safe expired-lease finalisation and
-- token-bound completion so stale workers cannot complete reused or expired claims.

alter table talkreach.notification_deliveries
  add column if not exists dispatch_phase text,
  add column if not exists lease_token uuid,
  add column if not exists send_started_at timestamptz,
  add column if not exists provider_accepted_at timestamptz;

update talkreach.notification_deliveries
   set dispatch_phase = case
     when status = 'succeeded' then 'provider_accepted'
     when status = 'failed' then 'permanent_failure'
     when status = 'ambiguous' then 'ambiguous'
     when status = 'cancelled' then 'cancelled'
     when status = 'pending' and next_retry_at is not null then 'retryable_rejected'
     else 'claimed'
   end
 where dispatch_phase is null;

alter table talkreach.notification_deliveries
  alter column dispatch_phase set default 'claimed',
  alter column dispatch_phase set not null;

alter table talkreach.notification_deliveries
  add constraint notification_deliveries_dispatch_phase_check
  check (
    dispatch_phase in (
      'claimed',
      'sending',
      'provider_accepted',
      'retryable_rejected',
      'permanent_failure',
      'ambiguous',
      'cancelled'
    )
  );

create or replace function talkreach.finalise_expired_notification_leases()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_count integer := 0;
  v_rows integer;
begin
  with stale as (
    select id
      from talkreach.notification_deliveries
     where status = 'processing'
       and leased_until_utc is not null
       and leased_until_utc < now()
       and dispatch_phase = 'sending'
       for update skip locked
  ), changed as (
    update talkreach.notification_deliveries d
       set status = 'ambiguous',
           dispatch_phase = 'ambiguous',
           send_started_at = coalesce(d.send_started_at, now()),
           next_retry_at = null,
           completed_at = null,
           lease_owner = null,
           lease_token = null,
           leased_until_utc = null,
           updated_at = now()
      from stale
     where d.id = stale.id
    returning 1
  )
  select count(*) into v_rows from changed;
  v_count := v_count + v_rows;

  with stale as (
    select id
      from talkreach.notification_deliveries
     where status = 'processing'
       and leased_until_utc is not null
       and leased_until_utc < now()
       and dispatch_phase = 'claimed'
       for update skip locked
  ), changed as (
    update talkreach.notification_deliveries d
       set status = case
             when d.attempt_count >= 5 then 'failed'::talkreach.operation_status
             else 'pending'::talkreach.operation_status
           end,
           dispatch_phase = case when d.attempt_count >= 5 then 'permanent_failure' else 'claimed' end,
           sanitised_error_code = case
             when d.attempt_count >= 5 and d.sanitised_error_code is null
               then 'max_attempts_exceeded'
             else d.sanitised_error_code
           end,
           next_retry_at = null,
           completed_at = null,
           lease_owner = null,
           lease_token = null,
           leased_until_utc = null,
           updated_at = now()
      from stale
     where d.id = stale.id
    returning 1
  )
  select count(*) into v_rows from changed;
  v_count := v_count + v_rows;

  return v_count;
end;
$$;

create or replace function talkreach.claim_notification_deliveries(
  p_worker_id text,
  p_limit integer default 10,
  p_lease_seconds integer default 300
)
returns setof talkreach.notification_deliveries
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_worker_id text := btrim(p_worker_id);
begin
  if v_worker_id is null or char_length(v_worker_id) < 1 or char_length(v_worker_id) > 120 then
    raise exception 'invalid notification worker id'
      using errcode = '22023';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception 'invalid notification claim limit'
      using errcode = '22023';
  end if;

  if p_lease_seconds is null or p_lease_seconds < 30 or p_lease_seconds > 3600 then
    raise exception 'invalid notification lease duration'
      using errcode = '22023';
  end if;

  perform talkreach.finalise_expired_notification_leases();

  return query
  with candidates as (
    select d.id
      from talkreach.notification_deliveries d
     where d.attempt_count < 5
       and (
         (d.status = 'pending' and (d.next_retry_at is null or d.next_retry_at <= now()))
         or (d.status = 'failed' and d.next_retry_at is not null and d.next_retry_at <= now())
       )
     order by d.created_at
     limit p_limit
       for update skip locked
  ), claimed as (
    update talkreach.notification_deliveries d
       set status = 'processing',
           dispatch_phase = 'claimed',
           attempt_count = d.attempt_count + 1,
           lease_owner = v_worker_id,
           lease_token = gen_random_uuid(),
           send_started_at = null,
           leased_until_utc = now() + make_interval(secs => p_lease_seconds),
           next_retry_at = null,
           updated_at = now()
      from candidates c
     where d.id = c.id
    returning d.*
  )
  select * from claimed;
end;
$$;

create or replace function talkreach.start_notification_delivery(
  p_delivery_id uuid,
  p_claim_token uuid,
  p_worker_id text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_worker_id text := nullif(btrim(p_worker_id), '');
begin
  if p_delivery_id is null or p_claim_token is null then
    raise exception 'missing notification delivery claim'
      using errcode = '22023';
  end if;

  update talkreach.notification_deliveries d
     set dispatch_phase = 'sending',
         send_started_at = now(),
         updated_at = now()
   where d.id = p_delivery_id
     and d.status = 'processing'
     and d.dispatch_phase = 'claimed'
     and d.lease_token = p_claim_token
     and d.leased_until_utc is not null
     and d.leased_until_utc >= now()
     and (v_worker_id is null or d.lease_owner = v_worker_id);

  if not found then
    raise exception 'notification delivery is not claimable'
      using errcode = '23P01';
  end if;
end;
$$;

revoke all on function talkreach.complete_notification_delivery(
  uuid, talkreach.operation_status, text, text, integer, text
) from public, anon, authenticated, service_role;

drop function if exists talkreach.complete_notification_delivery(
  uuid, talkreach.operation_status, text, text, integer, text
);

create or replace function talkreach.complete_notification_delivery(
  p_delivery_id uuid,
  p_status talkreach.operation_status,
  p_claim_token uuid,
  p_provider_message_id text default null,
  p_sanitised_error_code text default null,
  p_retry_delay_seconds integer default null,
  p_worker_id text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_worker_id text := nullif(btrim(p_worker_id), '');
  v_error_code text := nullif(btrim(p_sanitised_error_code), '');
begin
  if p_delivery_id is null then
    raise exception 'missing notification delivery id'
      using errcode = '22023';
  end if;

  if p_claim_token is null then
    raise exception 'missing notification claim token'
      using errcode = '22023';
  end if;

  if p_status not in ('pending', 'succeeded', 'failed', 'ambiguous', 'cancelled') then
    raise exception 'invalid notification completion status'
      using errcode = '22023';
  end if;

  if v_error_code is not null and v_error_code !~ '^[A-Za-z0-9_.:-]{1,64}$' then
    raise exception 'unsafe notification error code'
      using errcode = '22023';
  end if;

  if p_provider_message_id is not null
     and (char_length(p_provider_message_id) < 1 or char_length(p_provider_message_id) > 200) then
    raise exception 'invalid provider message id'
      using errcode = '22023';
  end if;

  if p_status = 'pending'
     and (p_retry_delay_seconds is null or p_retry_delay_seconds < 1 or p_retry_delay_seconds > 86400) then
    raise exception 'invalid notification retry delay'
      using errcode = '22023';
  end if;

  update talkreach.notification_deliveries d
     set status = p_status,
         dispatch_phase = case
           when p_status = 'succeeded' then 'provider_accepted'
           when p_status = 'pending' then 'retryable_rejected'
           when p_status = 'failed' then 'permanent_failure'
           when p_status = 'ambiguous' then 'ambiguous'
           else 'cancelled'
         end,
         provider_message_id = coalesce(p_provider_message_id, d.provider_message_id),
         provider_accepted_at = case when p_status = 'succeeded' then now() else d.provider_accepted_at end,
         sanitised_error_code = case when p_status = 'succeeded' then null else v_error_code end,
         next_retry_at = case
           when p_status = 'pending' and p_retry_delay_seconds is not null
             then now() + make_interval(secs => p_retry_delay_seconds)
           else null
         end,
         completed_at = case
           when p_status in ('succeeded', 'cancelled') then now()
           else null
         end,
         lease_owner = null,
         lease_token = null,
         leased_until_utc = null,
         updated_at = now()
   where d.id = p_delivery_id
     and d.status = 'processing'
     and d.dispatch_phase = 'sending'
     and d.lease_token = p_claim_token
     and d.leased_until_utc is not null
     and d.leased_until_utc >= now()
     and (v_worker_id is null or d.lease_owner = v_worker_id);

  if not found then
    raise exception 'notification delivery is not claimable'
      using errcode = '23P01';
  end if;
end;
$$;

revoke all on function talkreach.finalise_expired_notification_leases() from public, anon, authenticated;
revoke all on function talkreach.claim_notification_deliveries(text, integer, integer) from public, anon, authenticated;
revoke all on function talkreach.start_notification_delivery(uuid, uuid, text) from public, anon, authenticated;
revoke all on function talkreach.complete_notification_delivery(uuid, talkreach.operation_status, uuid, text, text, integer, text) from public, anon, authenticated;

grant execute on function talkreach.finalise_expired_notification_leases() to service_role;
grant execute on function talkreach.claim_notification_deliveries(text, integer, integer) to service_role;
grant execute on function talkreach.start_notification_delivery(uuid, uuid, text) to service_role;
grant execute on function talkreach.complete_notification_delivery(uuid, talkreach.operation_status, uuid, text, text, integer, text) to service_role;
