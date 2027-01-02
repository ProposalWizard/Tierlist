-- CHANGES THE DATABASE. NOT RUN YET. Needs Harry, Mikey or Leo's yes before anybody runs it.
--
-- What:  two new tables for Football Raiders.
--          raiders_grounds   one row for each player: his club's name, his rating, and where his buildings stand.
--          raiders_visits    one row for each raid on a real player's ground: who went, to whom, how it ended, and the orders, so it can be watched again.
-- Why:   without them the game works, but "Find a rival" only ever gives made-up clubs.
--
-- Nothing that exists is changed or deleted. Safe to run twice.
-- Players cannot read or write these tables from the browser. Only the site's own server can (app/api/raiders), and it plays every raid again itself.
-- Size: about 1 KB for a ground and 3 KB for a visit. Visits older than 14 days can be deleted at any time.
--
-- To undo:  drop table if exists raiders_visits, raiders_grounds;

create table if not exists raiders_grounds (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 18),
  rating     integer not null check (rating between 0 and 5000),
  ground     smallint[] not null check (cardinality(ground) between 4 and 700),
  finds      text[] not null default '{}' check (cardinality(finds) <= 6),
  shield     timestamptz not null default 'epoch',
  updated_at timestamptz not null default now()
);
create index if not exists raiders_grounds_near on raiders_grounds (rating, updated_at desc);

create table if not exists raiders_visits (
  id         uuid primary key,
  by_user    uuid not null references auth.users(id) on delete cascade,
  on_user    uuid not null references auth.users(id) on delete cascade,
  seed       bigint not null,
  ground     smallint[] not null,
  finds      text[] not null default '{}',
  by_name    text not null, on_name text not null,
  by_rating  integer not null, on_rating integer not null,
  opened_at  timestamptz not null default now(),
  done_at    timestamptz,
  stars      boolean[] check (stars is null or cardinality(stars) = 3),
  share      real not null default 0 check (share between 0 and 1),
  told       jsonb check (told is null or pg_column_size(told) < 40000),
  seen       boolean not null default false,
  check (by_user <> on_user)
);
create index if not exists raiders_visits_by on raiders_visits (by_user, opened_at desc);
create index if not exists raiders_visits_news on raiders_visits (on_user, done_at desc) where not seen;

alter table raiders_grounds enable row level security;
alter table raiders_visits enable row level security;
revoke all on raiders_grounds, raiders_visits from public, anon, authenticated;
grant select, insert, update, delete on raiders_grounds, raiders_visits to service_role;
