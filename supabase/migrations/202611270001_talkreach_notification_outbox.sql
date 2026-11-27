alter table talkreach.notification_deliveries
  add column if not exists template_key text,
  add column if not exists provider_name text,
  add column if not exists lease_owner text,
  add column if not exists leased_until_utc timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table talkreach.notification_deliveries
  add constraint notification_deliveries_template_check
  check (
    template_key is null
    or template_key in (
      'owner-general-enquiry',
      'owner-consultation-request',
      'client-general-acknowledgement',
      'client-consultation-acknowledgement',
      'client-confirmed-consultation',
      'client-declined-consultation',
      'client-reschedule-proposal',
      'client-cancellation-notice'
    )
  );

alter table talkreach.notification_deliveries
  add constraint notification_deliveries_provider_check
  check (provider_name is null or provider_name in ('gmail'));

create index if not exists notification_deliveries_claim_idx
  on talkreach.notification_deliveries (status, next_retry_at, created_at);

create index if not exists notification_deliveries_lease_idx
  on talkreach.notification_deliveries (leased_until_utc)
  where status = 'processing';

create or replace function talkreach.enqueue_enquiry_notification_jobs()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_suffix text := replace(new.idempotency_key, 'enq_', '');
begin
  if new.idempotency_key !~ '^enq_[0-9a-fA-F-]{1,80}$' then
    raise exception 'invalid enquiry idempotency key'
      using errcode = '22023';
  end if;

  insert into talkreach.notification_deliveries (
    operation_type,
    enquiry_id,
    recipient_email,
    idempotency_key,
    template_key,
    provider_name
  )
  values (
    'client_acknowledgement',
    new.id,
    new.email,
    'notification_client_' || new.enquiry_type || '_' || v_suffix,
    case
      when new.enquiry_type = 'general' then 'client-general-acknowledgement'
      else 'client-consultation-acknowledgement'
    end,
    'gmail'
  )
  on conflict (idempotency_key) do nothing;

  if new.enquiry_type = 'general' then
    insert into talkreach.notification_deliveries (
      operation_type,
      enquiry_id,
      recipient_email,
      idempotency_key,
      template_key,
      provider_name
    )
    values (
      'owner_enquiry',
      new.id,
      'talkreachmedia@gmail.com',
      'notification_owner_general_' || v_suffix,
      'owner-general-enquiry',
      'gmail'
    )
    on conflict (idempotency_key) do nothing;
  end if;

  return new;
end;
$$;

create or replace function talkreach.enqueue_consultation_notification_jobs()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_enquiry_key text;
  v_suffix text;
begin
  select idempotency_key
    into v_enquiry_key
    from talkreach.enquiries
   where id = new.enquiry_id;

  if v_enquiry_key is null or v_enquiry_key !~ '^enq_[0-9a-fA-F-]{1,80}$' then
    raise exception 'missing enquiry for consultation notification'
      using errcode = '22023';
  end if;

  v_suffix := replace(v_enquiry_key, 'enq_', '');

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
    'owner_enquiry',
    new.enquiry_id,
    new.id,
    'talkreachmedia@gmail.com',
    'notification_owner_consultation_' || v_suffix,
    'owner-consultation-request',
    'gmail'
  )
  on conflict (idempotency_key) do nothing;

  update talkreach.notification_deliveries d
     set consultation_id = new.id,
         updated_at = now()
   where d.idempotency_key = 'notification_client_consultation_' || v_suffix
     and d.operation_type = 'client_acknowledgement'
     and d.template_key = 'client-consultation-acknowledgement';

  return new;
end;
$$;

drop trigger if exists trg_enquiries_notification_jobs on talkreach.enquiries;
create trigger trg_enquiries_notification_jobs
after insert on talkreach.enquiries
for each row execute function talkreach.enqueue_enquiry_notification_jobs();

drop trigger if exists trg_consultation_requests_notification_jobs on talkreach.consultation_requests;
create trigger trg_consultation_requests_notification_jobs
after insert on talkreach.consultation_requests
for each row execute function talkreach.enqueue_consultation_notification_jobs();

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

  return query
  with candidates as (
    select d.id
      from talkreach.notification_deliveries d
     where d.attempt_count < 5
       and (
         (d.status = 'pending' and (d.next_retry_at is null or d.next_retry_at <= now()))
         or (d.status = 'failed' and d.next_retry_at is not null and d.next_retry_at <= now())
         or (d.status = 'processing' and d.leased_until_utc is not null and d.leased_until_utc < now())
       )
     order by d.created_at
     limit p_limit
       for update skip locked
  ), claimed as (
    update talkreach.notification_deliveries d
       set status = 'processing',
           attempt_count = d.attempt_count + 1,
           lease_owner = v_worker_id,
           leased_until_utc = now() + make_interval(secs => p_lease_seconds),
           updated_at = now()
      from candidates c
     where d.id = c.id
     returning d.*
  )
  select * from claimed;
end;
$$;

create or replace function talkreach.complete_notification_delivery(
  p_delivery_id uuid,
  p_status talkreach.operation_status,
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
         provider_message_id = coalesce(p_provider_message_id, d.provider_message_id),
         sanitised_error_code = v_error_code,
         next_retry_at = case
           when p_status = 'pending' and p_retry_delay_seconds is not null
             then now() + make_interval(secs => p_retry_delay_seconds)
            when p_status in ('failed', 'succeeded', 'cancelled', 'ambiguous')
              then null
           else d.next_retry_at
         end,
         completed_at = case
           when p_status in ('succeeded', 'cancelled') then now()
           else null
         end,
         lease_owner = null,
         leased_until_utc = null,
         updated_at = now()
   where d.id = p_delivery_id
     and d.status = 'processing'
     and (v_worker_id is null or d.lease_owner = v_worker_id);

  if not found then
    raise exception 'notification delivery is not claimable'
      using errcode = '23P01';
  end if;
end;
$$;

revoke all on function talkreach.enqueue_enquiry_notification_jobs() from public, anon, authenticated;
revoke all on function talkreach.enqueue_consultation_notification_jobs() from public, anon, authenticated;
revoke all on function talkreach.claim_notification_deliveries(text, integer, integer) from public, anon, authenticated;
revoke all on function talkreach.complete_notification_delivery(uuid, talkreach.operation_status, text, text, integer, text) from public, anon, authenticated;

grant execute on function talkreach.enqueue_enquiry_notification_jobs() to service_role;
grant execute on function talkreach.enqueue_consultation_notification_jobs() to service_role;
grant execute on function talkreach.claim_notification_deliveries(text, integer, integer) to service_role;
grant execute on function talkreach.complete_notification_delivery(uuid, talkreach.operation_status, text, text, integer, text) to service_role;
