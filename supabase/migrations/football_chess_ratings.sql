-- CHANGES THE DATABASE. NOT RUN YET. Needs Harry, Mikey or Leo's yes before anybody runs it.
--
-- What:  two new tables and one function for the online rating in Football Chess (working name Pawnalty).
--          football_chess_ratings   one row for each player: the rating, games played, games won.
--          football_chess_matches   one row for each rated match: who sat down, what each phone said happened, both numbers before and after.
--          football_chess_close     writes the result and both new numbers in one go, or not at all.
-- Why:   without them online games still work, but nobody has a rating (the game says "Not rated").
--
-- Nothing that exists is changed or deleted. Safe to run twice.
-- Players cannot read or write these tables from the browser. Only the site's own server can (app/api/football-chess/rated),
-- and it works out every number itself (lib/footballchess/elo.ts). The browser only says who won and sends the moves.
--
-- To undo:  drop function if exists football_chess_close(text, smallint, integer, integer, integer, integer);
--           drop table if exists football_chess_matches, football_chess_ratings;

create table if not exists football_chess_ratings (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  rating     integer not null default 1000 check (rating between 100 and 5000),
  games      integer not null default 0 check (games >= 0),
  won        integer not null default 0 check (won >= 0 and won <= games),
  updated_at timestamptz not null default now()
);
create index if not exists football_chess_ratings_best on football_chess_ratings (rating desc);

create table if not exists football_chess_matches (
  id         text primary key check (id ~ '^[A-Z]{5}-[0-9]{1,6}-[0-9]{1,10}$'),
  seed       bigint not null,
  seat0      uuid references auth.users(id) on delete set null,
  seat1      uuid references auth.users(id) on delete set null,
  says0      smallint check (says0 in (0, 1)),
  says1      smallint check (says1 in (0, 1)),
  said_at    timestamptz,
  moves0     integer[] not null default '{}' check (cardinality(moves0) <= 3000),
  moves1     integer[] not null default '{}' check (cardinality(moves1) <= 3000),
  done_at    timestamptz,
  winner     smallint check (winner in (0, 1)),
  before0    integer, before1 integer, after0 integer, after1 integer,
  created_at timestamptz not null default now(),
  check (seat0 is distinct from seat1 or seat0 is null)
);
create index if not exists football_chess_matches_seat0 on football_chess_matches (seat0, done_at desc);
create index if not exists football_chess_matches_seat1 on football_chess_matches (seat1, done_at desc);

alter table football_chess_ratings enable row level security;
alter table football_chess_matches enable row level security;
revoke all on football_chess_ratings, football_chess_matches from public, anon, authenticated;
grant select, insert, update on football_chess_ratings, football_chess_matches to service_role;

-- Closes one match. Says false, and changes nothing, if either number has moved since the server read it: the server then works it out again.
-- No winner: the match is closed and does not count.
create or replace function football_chess_close(p_id text, p_winner smallint, p_before0 integer, p_before1 integer, p_after0 integer, p_after1 integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare m football_chess_matches; r0 integer; r1 integer;
begin
  select * into m from football_chess_matches where id = p_id for update;
  if not found then return false; end if;
  if m.done_at is not null then return true; end if;
  if p_winner is null then
    update football_chess_matches set done_at = now() where id = p_id;
    return true;
  end if;
  if m.seat0 is null or m.seat1 is null then return false; end if;
  insert into football_chess_ratings (user_id) values (least(m.seat0, m.seat1)) on conflict do nothing;
  insert into football_chess_ratings (user_id) values (greatest(m.seat0, m.seat1)) on conflict do nothing;
  -- always locked in the same order, so two matches closing together cannot block each other
  perform 1 from football_chess_ratings where user_id in (m.seat0, m.seat1) order by user_id for update;
  select rating into r0 from football_chess_ratings where user_id = m.seat0;
  select rating into r1 from football_chess_ratings where user_id = m.seat1;
  if r0 <> p_before0 or r1 <> p_before1 then return false; end if;
  update football_chess_ratings set rating = p_after0, games = games + 1, won = won + (p_winner = 0)::int, updated_at = now() where user_id = m.seat0;
  update football_chess_ratings set rating = p_after1, games = games + 1, won = won + (p_winner = 1)::int, updated_at = now() where user_id = m.seat1;
  update football_chess_matches set done_at = now(), winner = p_winner, before0 = p_before0, before1 = p_before1, after0 = p_after0, after1 = p_after1 where id = p_id;
  return true;
end $$;
revoke all on function football_chess_close(text, smallint, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function football_chess_close(text, smallint, integer, integer, integer, integer) to service_role;
