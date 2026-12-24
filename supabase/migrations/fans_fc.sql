-- PENDING — CHANGES THE DATABASE — run in the Supabase SQL editor
--
-- FANS FC (Harry, 1 Dec 2026). "Can TikTok take a Sunday league club to the
-- Premier League? The most-liked comment makes every decision."
-- Plan: docs/plans/2026-12-01-fans-fc.md
--
-- What: adds FOUR new tables. It changes no table that exists today.
--   fans_fc_club     one row (id 1): name (null = not voted yet), kit colours,
--                    crest, league name, day number, squad strength, TikTok link.
--   fans_fc_squad    followers who asked for a shirt with /join-squad on
--                    Discord: shirt name, position, Discord user id, consent,
--                    shirt number, status (pending → approved, or removed).
--   fans_fc_votes    the day's question, its options, the winner, where it came from.
--   fans_fc_matches  one row per matchday: opponent, score, our scorers, every
--                    goal and the rest of the round (events). The league
--                    table is worked out from these rows, not stored.
-- Who can do what:
--   Anyone (the public page /fans-fc) can READ the club, the votes, the
--   matches, and APPROVED squad names (never the Discord id: that column is
--   not granted to the browser).
--   Nobody writes from the browser. Writes go through the site's server only
--   (service key): /admin/fans-fc (admins) and the Discord bot (/join-squad).
-- Until this runs: /fans-fc shows "Coming soon — join the squad on Discord",
--   /admin/fans-fc shows a red "not set up" line, and /join-squad says the
--   squad isn't open yet. Safe to run twice.

create table if not exists public.fans_fc_club (
  id              int primary key default 1,
  name            text,
  kit_primary     text not null default '#16a34a',
  kit_secondary   text not null default '#ffffff',
  crest           text not null default 'shield',
  league_name     text not null default 'Sunday League Division 7',
  day             int  not null default 1,
  squad_strength  numeric(4,1) not null default 47,
  tiktok_url      text,
  updated_at      timestamptz not null default now(),
  constraint fans_fc_club_one_row check (id = 1),
  constraint fans_fc_club_name_len check (name is null or char_length(name) between 1 and 40),
  constraint fans_fc_club_colours check (kit_primary ~ '^#[0-9a-fA-F]{6}$' and kit_secondary ~ '^#[0-9a-fA-F]{6}$'),
  constraint fans_fc_club_crest check (crest in ('shield', 'round', 'star')),
  constraint fans_fc_club_day check (day between 1 and 1000),
  constraint fans_fc_club_strength check (squad_strength between 30 and 90),
  constraint fans_fc_club_tiktok check (tiktok_url is null or tiktok_url ~ '^https://(www\.)?tiktok\.com/')
);
insert into public.fans_fc_club (id) values (1) on conflict (id) do nothing;

create table if not exists public.fans_fc_squad (
  id               uuid primary key default gen_random_uuid(),
  display_name     text not null,
  position         text not null,
  discord_user_id  text,
  joined_at        timestamptz not null default now(),
  consent          boolean not null default true,
  shirt_number     int,
  status           text not null default 'pending',
  reviewed_at      timestamptz,
  constraint fans_fc_squad_name check (char_length(display_name) between 1 and 16 and display_name ~ '^[[:alnum:] ]+$'),
  constraint fans_fc_squad_position check (position in ('GK', 'DEF', 'MID', 'FWD')),
  constraint fans_fc_squad_consent check (consent),
  constraint fans_fc_squad_shirt check (shirt_number is null or shirt_number between 1 and 99),
  constraint fans_fc_squad_status check (status in ('pending', 'approved', 'removed')),
  constraint fans_fc_squad_discord check (discord_user_id is null or discord_user_id ~ '^[0-9]{5,25}$')
);
-- One live name per Discord account (a removed one can ask again).
create unique index if not exists fans_fc_squad_one_per_discord
  on public.fans_fc_squad (discord_user_id) where status <> 'removed' and discord_user_id is not null;
-- No two approved players share a shirt number.
create unique index if not exists fans_fc_squad_shirt_unique
  on public.fans_fc_squad (shirt_number) where status = 'approved' and shirt_number is not null;

create table if not exists public.fans_fc_votes (
  id              uuid primary key default gen_random_uuid(),
  day             int not null,
  question        text not null,
  options         jsonb not null,
  winning_option  int,
  source_note     text,
  created_at      timestamptz not null default now(),
  decided_at      timestamptz,
  constraint fans_fc_votes_question check (char_length(question) between 1 and 140),
  constraint fans_fc_votes_options check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  constraint fans_fc_votes_winner check (winning_option is null or (winning_option >= 0 and winning_option < jsonb_array_length(options)))
);
create index if not exists fans_fc_votes_day on public.fans_fc_votes (day desc, created_at desc);

create table if not exists public.fans_fc_matches (
  id             uuid primary key default gen_random_uuid(),
  day            int not null unique,
  opponent       text not null,
  home           boolean not null,
  goals_for      int not null check (goals_for >= 0),
  goals_against  int not null check (goals_against >= 0),
  scorers        jsonb not null default '[]'::jsonb,
  events         jsonb not null default '{}'::jsonb,
  played_at      timestamptz not null default now()
);

-- ── Who can read what ───────────────────────────────────────────────────────
alter table public.fans_fc_club    enable row level security;
alter table public.fans_fc_squad   enable row level security;
alter table public.fans_fc_votes   enable row level security;
alter table public.fans_fc_matches enable row level security;

revoke all on public.fans_fc_club, public.fans_fc_squad, public.fans_fc_votes, public.fans_fc_matches from anon, authenticated;
grant select on public.fans_fc_club, public.fans_fc_votes, public.fans_fc_matches to anon, authenticated;
-- The squad: only these columns, never discord_user_id.
grant select (id, display_name, position, joined_at, shirt_number, status) on public.fans_fc_squad to anon, authenticated;

drop policy if exists "Public read fans_fc_club" on public.fans_fc_club;
create policy "Public read fans_fc_club" on public.fans_fc_club for select using (true);
drop policy if exists "Public read fans_fc_votes" on public.fans_fc_votes;
create policy "Public read fans_fc_votes" on public.fans_fc_votes for select using (true);
drop policy if exists "Public read fans_fc_matches" on public.fans_fc_matches;
create policy "Public read fans_fc_matches" on public.fans_fc_matches for select using (true);
drop policy if exists "Public read approved fans_fc_squad" on public.fans_fc_squad;
create policy "Public read approved fans_fc_squad" on public.fans_fc_squad for select using (status = 'approved');
-- No insert/update/delete policies: only the service role writes.

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- select relname, relrowsecurity from pg_class where relname like 'fans_fc_%' and relkind = 'r';  -- expect 4 rows, all true
-- select * from public.fans_fc_club;                                                              -- expect 1 row, name null, day 1
