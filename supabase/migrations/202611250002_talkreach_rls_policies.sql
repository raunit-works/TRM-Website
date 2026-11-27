create or replace function talkreach.is_allowlisted_owner()
returns boolean
language sql
stable
security definer
set search_path = talkreach, public, pg_temp
set row_security = off
as $$
  select exists (
    select 1
    from talkreach.owner_profiles
    where auth_user_id = auth.uid()
      and active is true
      and mfa_enforced is true
      and email = 'talkreachmedia@gmail.com'
      and coalesce((select auth.jwt() ->> 'email'), '') = 'talkreachmedia@gmail.com'
      and coalesce((select auth.jwt() ->> 'email_verified'), '') = 'true'
      and coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
  );
$$;

alter table talkreach.owner_profiles enable row level security;
alter table talkreach.service_catalogue enable row level security;
alter table talkreach.enquiries enable row level security;
alter table talkreach.enquiry_services enable row level security;
alter table talkreach.consultation_requests enable row level security;
alter table talkreach.booking_availability_settings enable row level security;
alter table talkreach.availability_overrides enable row level security;
alter table talkreach.consultation_reservations enable row level security;
alter table talkreach.review_tokens enable row level security;
alter table talkreach.approval_actions enable row level security;
alter table talkreach.notification_deliveries enable row level security;
alter table talkreach.calendar_operations enable row level security;
alter table talkreach.audit_logs enable row level security;

alter table talkreach.owner_profiles force row level security;
alter table talkreach.service_catalogue force row level security;
alter table talkreach.enquiries force row level security;
alter table talkreach.enquiry_services force row level security;
alter table talkreach.consultation_requests force row level security;
alter table talkreach.booking_availability_settings force row level security;
alter table talkreach.availability_overrides force row level security;
alter table talkreach.consultation_reservations force row level security;
alter table talkreach.review_tokens force row level security;
alter table talkreach.approval_actions force row level security;
alter table talkreach.notification_deliveries force row level security;
alter table talkreach.calendar_operations force row level security;
alter table talkreach.audit_logs force row level security;

revoke all on all tables in schema talkreach from public, anon, authenticated;
revoke all on all sequences in schema talkreach from public, anon, authenticated;
revoke all on function talkreach.is_allowlisted_owner() from public, anon;

grant usage on schema talkreach to anon, authenticated, service_role;
grant execute on function talkreach.is_allowlisted_owner() to authenticated, service_role;
grant all on all tables in schema talkreach to service_role;
grant usage, select on all sequences in schema talkreach to service_role;

grant select on talkreach.owner_profiles to authenticated;
grant select on talkreach.service_catalogue to authenticated;
grant select on talkreach.enquiries to authenticated;
grant select on talkreach.enquiry_services to authenticated;
grant select on talkreach.consultation_requests to authenticated;
grant select on talkreach.booking_availability_settings to authenticated;
grant select on talkreach.availability_overrides to authenticated;
grant select on talkreach.consultation_reservations to authenticated;
grant select on talkreach.approval_actions to authenticated;

create policy owner_profiles_select_self
on talkreach.owner_profiles
for select
to authenticated
using (
  active is true
  and mfa_enforced is true
  and auth_user_id = auth.uid()
  and email = 'talkreachmedia@gmail.com'
  and coalesce((select auth.jwt() ->> 'email'), '') = 'talkreachmedia@gmail.com'
  and coalesce((select auth.jwt() ->> 'email_verified'), '') = 'true'
  and coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
);

create policy service_catalogue_owner_select
on talkreach.service_catalogue
for select
to authenticated
using (active is true and talkreach.is_allowlisted_owner());

create policy enquiries_owner_select
on talkreach.enquiries
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy enquiry_services_owner_select
on talkreach.enquiry_services
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy consultation_requests_owner_select
on talkreach.consultation_requests
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy booking_availability_settings_owner_select
on talkreach.booking_availability_settings
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy availability_overrides_owner_select
on talkreach.availability_overrides
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy consultation_reservations_owner_select
on talkreach.consultation_reservations
for select
to authenticated
using (talkreach.is_allowlisted_owner());

create policy approval_actions_owner_select
on talkreach.approval_actions
for select
to authenticated
using (talkreach.is_allowlisted_owner());
