-- Phase 2 forward-only addition. No existing object is altered or dropped.
-- Safe, atomic public submission entry point. Executable only by service_role.

create or replace function talkreach.submit_enquiry(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, talkreach
as $$
declare
  v_now timestamptz := now();
  v_submission_id text := p_payload->>'submissionId';
  v_key text := p_payload->>'idempotencyKey';
  v_fingerprint text := p_payload->>'payloadFingerprint';
  v_enquiry_type text := p_payload->>'enquiryType';
  v_source text := p_payload->>'source';
  v_reference text := 'ENQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_consultation_reference text;
  v_enquiry_id uuid;
  v_service_code text;
  v_seen_services text[] := '{}'::text[];
  v_existing_id uuid;
  v_existing_reference text;
  v_existing_fingerprint text;
  v_booking_enabled boolean := false;
  v_duration integer;
  v_buffer integer;
  v_start_utc timestamptz;
  v_owner_date date;
  v_owner_time time;
  v_client_date date;
  v_client_time time;
  v_client_timezone text;
begin
  if jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception using errcode = '22023', message = 'invalid submission payload';
  end if;

  if v_submission_id !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'
     or v_key is null or v_fingerprint !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid submission identifiers';
  end if;

  if v_enquiry_type not in ('general', 'consultation')
     or v_source not in ('homepage', 'services_page', 'process_page', 'contact_page', 'direct_contact')
     or (p_payload->>'privacyAcknowledged')::boolean is distinct from true then
    raise exception using errcode = '22023', message = 'invalid enquiry fields';
  end if;

  if p_payload->>'fullName' is null
     or p_payload->>'professionalRole' is null
     or p_payload->>'email' is null
     or p_payload->>'phone' is null
     or p_payload->>'requirements' is null
     or char_length(p_payload->>'fullName') not between 2 and 120
     or char_length(p_payload->>'professionalRole') not between 2 and 120
     or char_length(p_payload->>'requirements') not between 10 and 5000
     or (p_payload->>'email') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or (p_payload->>'phone') !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception using errcode = '22023', message = 'invalid enquiry fields';
  end if;

  select booking_enabled, duration_minutes, buffer_minutes
    into v_booking_enabled, v_duration, v_buffer
    from talkreach.booking_availability_settings
   where singleton = true;

  if not found then
    raise exception using errcode = 'PGRST000', message = 'booking settings unavailable';
  end if;

  if v_enquiry_type = 'consultation' and not v_booking_enabled then
    raise exception using errcode = '22023', message = 'booking_disabled';
  end if;

  if jsonb_typeof(p_payload->'serviceIds') is distinct from 'array'
     or jsonb_array_length(p_payload->'serviceIds') < 1
     or jsonb_array_length(p_payload->'serviceIds') > 6 then
    raise exception using errcode = '22023', message = 'invalid service selection';
  end if;

  for v_service_code in select value::text from jsonb_array_elements_text(p_payload->'serviceIds') as value
  loop
    if v_service_code = any(v_seen_services) then
      raise exception using errcode = '22023', message = 'duplicate service selected';
    end if;
    v_seen_services := array_append(v_seen_services, v_service_code);

    if not exists (
      select 1 from talkreach.service_catalogue
       where service_code = v_service_code and active is true
     ) then
      raise exception using errcode = '22023', message = 'inactive service selected';
    end if;
  end loop;

  select id, public_reference, payload_fingerprint
    into v_existing_id, v_existing_reference, v_existing_fingerprint
    from talkreach.enquiries
   where idempotency_key = v_key;

  if found then
    if v_existing_fingerprint is distinct from v_fingerprint then
      raise exception using errcode = '22023', message = 'idempotency payload mismatch';
    end if;

    select public_reference into v_consultation_reference
      from talkreach.consultation_requests
     where enquiry_id = v_existing_id;

    return jsonb_build_object(
      'enquiryReference', v_existing_reference,
      'consultationReference', v_consultation_reference,
      'duplicate', true
    );
  end if;

  if v_enquiry_type = 'consultation' then
    v_start_utc := (p_payload->>'requestedStartUtcISO')::timestamptz;
    v_client_timezone := p_payload->>'clientTimezone';

    if v_start_utc is null or v_client_timezone is null
       or talkreach.is_valid_iana_timezone(v_client_timezone) is not true then
      raise exception using errcode = '22023', message = 'invalid consultation timezone or instant';
    end if;

    v_owner_date := (p_payload->>'requestedOwnerLocalDate')::date;
    v_owner_time := (p_payload->>'requestedOwnerLocalTime')::time;
    v_client_date := (p_payload->>'requestedClientLocalDate')::date;
    v_client_time := (p_payload->>'requestedClientLocalTime')::time;

    if v_owner_date is distinct from ((v_start_utc at time zone 'Asia/Kolkata')::date)
       or v_owner_time is distinct from (date_trunc('minute', v_start_utc at time zone 'Asia/Kolkata')::time)
       or v_client_date is distinct from ((v_start_utc at time zone v_client_timezone)::date)
       or v_client_time is distinct from (date_trunc('minute', v_start_utc at time zone v_client_timezone)::time) then
      raise exception using errcode = '22023', message = 'invalid consultation slot metadata';
    end if;
  end if;

  begin
    insert into talkreach.enquiries (
      public_reference,
      enquiry_type,
      full_name,
      professional_role,
      email,
      phone_e164,
      clinic_name,
      city,
      social_profile_url,
      requirements,
      source,
      privacy_acknowledged,
      privacy_acknowledged_at,
      idempotency_key,
      payload_fingerprint
    )
    values (
      v_reference,
      v_enquiry_type::talkreach.enquiry_type,
      p_payload->>'fullName',
      p_payload->>'professionalRole',
      p_payload->>'email',
      p_payload->>'phone',
      nullif(p_payload->>'clinicName', ''),
      nullif(p_payload->>'city', ''),
      nullif(p_payload->>'socialProfileUrl', ''),
      p_payload->>'requirements',
      v_source,
      (p_payload->>'privacyAcknowledged')::boolean,
      v_now,
      v_key,
      v_fingerprint
    )
    returning id into v_enquiry_id;

    insert into talkreach.enquiry_services (enquiry_id, service_code)
    select v_enquiry_id, value::text
      from jsonb_array_elements_text(p_payload->'serviceIds') as value;

    if v_enquiry_type = 'consultation' then
      v_consultation_reference := 'CON-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

      insert into talkreach.consultation_requests (
        public_reference,
        enquiry_id,
        requested_owner_local_date,
        requested_owner_local_time,
        owner_timezone,
        client_timezone,
        requested_client_local_date,
        requested_client_local_time,
        requested_start_utc,
        requested_end_utc,
        requested_occupied_until_utc,
        duration_minutes,
        buffer_minutes,
        meeting_mode,
        business_status,
        calendar_status,
        meet_status,
        idempotency_key
      )
      values (
        v_consultation_reference,
        v_enquiry_id,
        v_owner_date,
        v_owner_time,
        'Asia/Kolkata',
        v_client_timezone,
        v_client_date,
        v_client_time,
        v_start_utc,
        v_start_utc + (v_duration * interval '1 minute'),
        v_start_utc + ((v_duration + v_buffer) * interval '1 minute'),
        v_duration,
        v_buffer,
        'google_meet',
        'pending_approval'::talkreach.consultation_status,
        'not_required'::talkreach.calendar_sync_status,
        'not_generated'::talkreach.meet_generation_status,
        'con_' || v_submission_id
      );
    end if;

    insert into talkreach.audit_logs (
      actor_type,
      action,
      entity_type,
      entity_id,
      metadata
    )
    values (
      'system',
      'public_enquiry_submitted',
      'enquiry',
      v_enquiry_id,
        jsonb_build_object(
          'enquiryType', v_enquiry_type,
          'hasConsultation', v_enquiry_type = 'consultation',
          'serviceCount', jsonb_array_length(p_payload->'serviceIds'),
          'detectedClientTimezone', p_payload->'clientTimezoneDetected'
        )
    );
  exception
    when unique_violation then
      select id, public_reference, payload_fingerprint
        into v_existing_id, v_existing_reference, v_existing_fingerprint
        from talkreach.enquiries
       where idempotency_key = v_key;

      if not found then
        raise;
      end if;

      if v_existing_fingerprint is distinct from v_fingerprint then
        raise exception using errcode = '22023', message = 'idempotency payload mismatch';
      end if;

      select public_reference into v_consultation_reference
        from talkreach.consultation_requests
       where enquiry_id = v_existing_id;

      return jsonb_build_object(
        'enquiryReference', v_existing_reference,
        'consultationReference', v_consultation_reference,
        'duplicate', true
      );
    when exclusion_violation then
      raise exception using errcode = '23P01', message = 'slot no longer eligible';
  end;

  return jsonb_build_object(
    'enquiryReference', v_reference,
    'consultationReference', v_consultation_reference,
    'duplicate', false
  );
end;
$$;

revoke all on function talkreach.submit_enquiry(jsonb) from public, anon, authenticated;
grant execute on function talkreach.submit_enquiry(jsonb) to service_role;

comment on function talkreach.submit_enquiry(jsonb) is
  'Phase 2 atomic public submission entry point; service_role only; no external side effects.';
