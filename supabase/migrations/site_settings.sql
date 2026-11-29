-- PENDING — CHANGES THE DATABASE — run in the Supabase SQL editor
--
-- THE LAUNCH SWITCH (Harry, 28 Nov 2026: the closed beta plan, step 1).
--
-- What: adds ONE new table, site_settings (a name and a value). Its first
--       and only row today is launch_mode: live | coming_soon | closed_beta |
--       open_beta. It changes no table that exists today.
-- Who can do what: anyone may READ it (the home page and the game's lock read
--       the mode). Nobody can write it from the browser: only the site's
--       server, with the service key, after an admin presses a button on
--       Admin → Launch (app/api/admin/launch).
-- Until this runs: the site reads NEXT_PUBLIC_LAUNCH_MODE, and with that
--       unset it is "live" — exactly today's site. Admin → Launch shows a red
--       line naming this file. Safe to run twice.

create table if not exists public.site_settings (
  key         text primary key,
  value       text not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id) on delete set null,
  constraint site_settings_key_len   check (char_length(key) between 1 and 60),
  constraint site_settings_value_len check (char_length(value) <= 2000)
);

alter table public.site_settings enable row level security;

revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;

drop policy if exists "site_settings: anyone may read" on public.site_settings;
create policy "site_settings: anyone may read"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

-- No insert, update or delete policy on purpose: only the service role writes.

-- Today's site, unchanged: the switch starts on "live".
insert into public.site_settings (key, value) values ('launch_mode', 'live')
  on conflict (key) do nothing;

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- Expect one row: launch_mode | live
-- select key, value, updated_at from public.site_settings;
