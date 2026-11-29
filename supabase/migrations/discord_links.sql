-- PENDING — CHANGES THE DATABASE — run in the Supabase SQL editor
--
-- DISCORD LINKS (Harry, 28 Nov 2026: the closed beta plan, step 4).
--
-- What: adds ONE new table, discord_links: which Discord account belongs to
--       which Knowitball account. Made when a player types /link in the
--       Discord and opens the link it gives them. One Discord per account and
--       one account per Discord. It changes no table that exists today.
-- Who can do what: nobody from the browser. RLS on, no policies: only the
--       site's server (service key) reads or writes it.
-- Until this runs: /link's page says linking isn't ready, /code says "link
--       your account first", and nobody gets Discord DMs or roles from the
--       site. Safe to run twice.

create table if not exists public.discord_links (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  discord_user_id  text not null unique,
  linked_at        timestamptz not null default now(),
  constraint discord_links_id_shape check (discord_user_id ~ '^[0-9]{5,25}$')
);

alter table public.discord_links enable row level security;
revoke all on public.discord_links from anon, authenticated;
-- No policies on purpose: only the service role can read or write.

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
--  where n.nspname = 'public' and c.relname = 'discord_links';   -- expect true
