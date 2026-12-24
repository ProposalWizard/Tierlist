-- PENDING — CHANGES THE DATABASE — run in the Supabase SQL editor
--
-- THE BETA QUEUE AND WAVES (Harry, 28 Nov 2026: the closed beta plan, step 2).
--
-- What: adds TWO new tables. It changes no table that exists today.
--   1. beta_queue — one row per account in the queue: when it joined, where
--      from, its own invite code (ref_code), who invited it (referred_by),
--      bonus places from friends it brought, queued or invited, which wave,
--      Founding Player (the first 100 let in), the "Also send me Knowitball
--      news" box (unticked unless they tick it), and when they saw "You're in".
--   2. beta_waves — one row each time an admin presses "Open next wave": the
--      audit list on Admin → Launch.
-- Who can do what: nobody from the browser. RLS on, no policies: only the
--      site's server (service key) reads or writes, through /api/beta/* and
--      /api/admin/beta. A player sees only their own place, via the server.
-- Until this runs: /beta says the queue opens soon (the email box still
--      works), Admin → Launch shows a red line naming this file, and in Closed
--      beta nobody but admins and testers can play the game. Safe to run twice.

create table if not exists public.beta_queue (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  email             text,
  joined_at         timestamptz not null default now(),
  source            text not null default 'beta',
  ref_code          text not null unique,
  referred_by       uuid references auth.users(id) on delete set null,
  bonus             int  not null default 0,
  status            text not null default 'queued',
  wave              int,
  invited_at        timestamptz,
  invited_by        text,          -- 'wave' | 'code'
  founding          boolean not null default false,
  marketing_opt_in  boolean not null default false,
  notice_seen_at    timestamptz,
  created_at        timestamptz not null default now(),
  constraint beta_queue_status check (status in ('queued', 'invited')),
  constraint beta_queue_source_len check (char_length(source) <= 40),
  constraint beta_queue_ref_len check (char_length(ref_code) between 4 and 16),
  constraint beta_queue_no_self_ref check (referred_by is null or referred_by <> user_id)
);

create index if not exists beta_queue_status_joined on public.beta_queue (status, joined_at);
create index if not exists beta_queue_email on public.beta_queue (lower(email));

create table if not exists public.beta_waves (
  id          bigint generated always as identity primary key,
  wave        int not null,
  size        int not null,
  invited     int not null default 0,
  opened_by   uuid references auth.users(id) on delete set null,
  opened_at   timestamptz not null default now(),
  note        text
);

alter table public.beta_queue enable row level security;
alter table public.beta_waves enable row level security;
revoke all on public.beta_queue from anon, authenticated;
revoke all on public.beta_waves from anon, authenticated;
-- No policies on purpose: only the service role can read or write.

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- Expect both tables, rls on (true), 0 policies:
-- select c.relname, c.relrowsecurity,
--        (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
--   from pg_class c join pg_namespace n on n.oid = c.relnamespace
--  where n.nspname = 'public' and c.relname in ('beta_queue', 'beta_waves');
