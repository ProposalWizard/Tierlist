-- PENDING — CHANGES THE DATABASE — run in the Supabase SQL editor
--
-- ONE-USE BETA CODES (Harry, 28 Nov 2026: the closed beta plan, step 3).
-- Run AFTER beta_queue.sql.
--
-- What: adds ONE new table, beta_codes, and ONE function, redeem_beta_code.
--       It changes no table that exists today.
--   beta_codes — codes an admin makes on Admin → Launch for creators,
--       giveaways and friends: the code, a note ("creator: X"), who made it,
--       who used it and when, how many uses it allows (1 unless changed) and
--       how many it has had.
--   redeem_beta_code(code, user) — uses a code once, safely, even if two
--       people type the same code at the same moment. Only the site's server
--       may call it.
-- Who can do what: nobody from the browser. RLS on, no policies; the function
--       is callable by the service role only.
-- Until this runs: "Have a code?" on /beta says codes aren't ready yet, and
--       Admin → Launch's codes box shows a red line naming this file.
--       Safe to run twice.

create table if not exists public.beta_codes (
  code        text primary key,
  note        text,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  used_by     uuid references auth.users(id) on delete set null,
  used_at     timestamptz,
  max_uses    int not null default 1,
  uses        int not null default 0,
  active      boolean not null default true,
  constraint beta_codes_len check (char_length(code) between 4 and 16),
  constraint beta_codes_note_len check (note is null or char_length(note) <= 120),
  constraint beta_codes_uses check (uses >= 0 and max_uses >= 1 and uses <= max_uses)
);

alter table public.beta_codes enable row level security;
revoke all on public.beta_codes from anon, authenticated;

-- 'ok' | 'unknown' | 'used' | 'off'. Takes one use of the code for this user.
create or replace function public.redeem_beta_code(p_code text, p_user uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.beta_codes%rowtype;
begin
  select * into r from public.beta_codes where code = upper(p_code) for update;
  if not found then return 'unknown'; end if;
  if not r.active then return 'off'; end if;
  if r.uses >= r.max_uses then return 'used'; end if;
  update public.beta_codes
     set uses = uses + 1,
         used_by = coalesce(used_by, p_user),
         used_at = coalesce(used_at, now())
   where code = r.code;
  return 'ok';
end;
$$;

revoke all on function public.redeem_beta_code(text, uuid) from public, anon, authenticated;
grant execute on function public.redeem_beta_code(text, uuid) to service_role;

-- ── Verify (run after) ──────────────────────────────────────────────────────
-- select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
--  where n.nspname = 'public' and c.relname = 'beta_codes';                  -- expect true
-- select has_function_privilege('anon', 'public.redeem_beta_code(text, uuid)', 'execute');  -- expect false
