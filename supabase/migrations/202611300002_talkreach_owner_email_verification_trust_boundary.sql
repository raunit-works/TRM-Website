create or replace function talkreach.owner_email_confirmed(
  p_expected_email text default 'talkreachmedia@gmail.com'
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, talkreach
set row_security = off
as $$
  select exists (
    select 1
    from auth.users
    where id = auth.uid()
      and lower(coalesce(email, '')) = lower(p_expected_email)
      and email_confirmed_at is not null
  );
$$;

revoke all on function talkreach.owner_email_confirmed(text) from public, anon;
grant execute on function talkreach.owner_email_confirmed(text) to authenticated, service_role;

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
      and talkreach.owner_email_confirmed('talkreachmedia@gmail.com')
      and coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
  );
$$;

drop policy if exists owner_profiles_select_self on talkreach.owner_profiles;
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
  and coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
  and talkreach.owner_email_confirmed('talkreachmedia@gmail.com')
);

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
  if not talkreach.owner_email_confirmed(p_expected_email) then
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
