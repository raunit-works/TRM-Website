insert into talkreach.service_catalogue (service_code, label, is_combined_package)
values
  ('personal-branding-strategy', 'Personal Branding & Strategy', false),
  ('profile-management', 'Profile Management', false),
  ('medical-content-scripting', 'Medical Content & Scripting', false),
  ('video-production-design', 'Video Production & Design', false),
  ('social-media-management-analytics', 'Social Media Management & Analytics', false),
  ('complete-digital-management', 'Complete Digital Management', true)
on conflict (service_code) do update
  set label = excluded.label,
      is_combined_package = excluded.is_combined_package,
      active = true;

insert into talkreach.booking_availability_settings (
  singleton,
  working_days,
  appointment_start_local,
  appointment_end_local,
  slot_interval_minutes,
  duration_minutes,
  buffer_minutes,
  min_lead_minutes,
  booking_horizon_days,
  owner_timezone,
  client_timezone_fallback,
  booking_enabled
)
values (
  true,
  '{}'::integer[],
  null,
  null,
  30,
  30,
  5,
  1440,
  30,
  'Asia/Kolkata',
  'Asia/Kolkata',
  false
)
on conflict (singleton) do update
  set buffer_minutes = excluded.buffer_minutes,
      owner_timezone = excluded.owner_timezone,
      client_timezone_fallback = excluded.client_timezone_fallback,
      booking_enabled = false;

insert into talkreach.owner_profiles (
  auth_user_id,
  email,
  display_name,
  active,
  mfa_enforced
)
values (
  null,
  'talkreachmedia@gmail.com',
  'Talkreach Media Owner',
  false,
  false
)
on conflict (email) do update
  set display_name = excluded.display_name;
