-- Pro Career: you against your mates (Mikey, 26 Dec 2026).
--
-- One row per account: best league trophies, level, club, and the best score on
-- one day's challenge. Written only by app/api/pro-career/board/route.ts with
-- the service key; browsers can neither read nor write it. No name is kept
-- here: it is read from user_profiles, so a changed username shows at once.
--
-- Until this runs, the game says the table is not switched on yet. Nothing breaks.
-- Run in the Supabase SQL Editor. Idempotent: safe to re-run. Touches no other table.

CREATE TABLE IF NOT EXISTS pro_career_board (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  best_cups  INT NOT NULL DEFAULT 0 CHECK (best_cups BETWEEN 0 AND 100000),
  level      INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 100),
  club       TEXT CHECK (club IS NULL OR club ~ '^c-[a-z]{1,12}$'),
  day        DATE,
  day_best   INT NOT NULL DEFAULT 0 CHECK (day_best BETWEEN 0 AND 100000),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE pro_career_board ENABLE ROW LEVEL SECURITY; -- and no policies: the server only
REVOKE ALL ON pro_career_board FROM anon, authenticated;
