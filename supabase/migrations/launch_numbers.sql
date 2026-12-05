-- RUN on 5 Dec 2026 (Harry said yes; run from the session, checked with select * from launch_numbers)
--
-- THE LAUNCH NUMBERS, IN SUPABASE (Harry, 5 Dec 2026: "can we access that
-- information easily on Supabase").
--
-- What: adds ONE view, launch_numbers. It is a saved question, not a table:
--       it stores nothing and changes no table. One row, always up to date:
--       the launch switch, who is playing, the beta queue.
-- Where to see it: Supabase → Table Editor → launch_numbers (under Views).
-- Who can read it: only the Supabase dashboard and the site's server (the
--       service key). Not the browser, not players.
-- Until this runs: nothing is broken. Admin → Launch shows the same numbers.
-- Safe to run twice.

create or replace view public.launch_numbers
with (security_invoker = true) as
select
  (select value from public.site_settings where key = 'launch_mode')                                  as launch_mode,
  (select count(*) from public.star_careers where updated_at > now() - interval '15 minutes')        as playing_now,
  (select count(*) from public.star_careers where updated_at > now() - interval '1 day')             as played_today,
  (select count(*) from public.star_careers where updated_at > now() - interval '7 days')            as played_this_week,
  (select count(*) from public.star_careers)                                                         as saves_ever,
  (select count(*) from public.beta_queue where status = 'invited')                                  as let_into_beta,
  (select count(*) from public.beta_queue where status = 'queued')                                   as in_the_queue,
  (select count(*) from public.beta_signups)                                                         as email_list,
  (select value from public.site_settings where key = 'app_link_app_store')                          as iphone_app_link,
  (select value from public.site_settings where key = 'app_link_steam')                              as steam_link;

revoke all on public.launch_numbers from anon, authenticated;

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- Expect one row of numbers:
-- select * from public.launch_numbers;
