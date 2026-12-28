-- The leaderboard of retired careers (Harry, 24 Dec 2026; the playtest
-- report's "let people compare"). Leo, 6 Oct 2026: "a public board only with
-- cheat checks": the server works every score out itself from the career in
-- the player's own Hall of Fame, and turns away numbers no real career
-- reaches (lib/star/legendBoard.ts) and accounts the save guard flagged.
--
-- One row per account, and only for players who tapped "Join the
-- leaderboard". Nothing here says who the account is: the board shows the
-- made-up footballer's name.
--
-- Written and read by the server only (service key). RLS is on with no
-- policies, so the browser can do neither.
--
-- Needs star_legend_shares.sql first. Until this runs the Hall of Fame shows
-- "The leaderboard isn't switched on yet" and nothing else breaks.
-- Run in the Supabase SQL Editor. Safe to re-run.
--
-- To take somebody off:  DELETE FROM star_legend_board WHERE code = 'K7Q2XM';

CREATE TABLE IF NOT EXISTS star_legend_board (
  user_id      UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Stop sharing the career and it leaves the board too.
  code         TEXT NOT NULL UNIQUE REFERENCES star_legend_shares(code) ON DELETE CASCADE,
  name         TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  club         TEXT NOT NULL,
  title        TEXT NOT NULL,
  score        INTEGER NOT NULL CHECK (score BETWEEN 0 AND 1000),
  goals        INTEGER NOT NULL CHECK (goals >= 0),
  trophies     INTEGER NOT NULL CHECK (trophies >= 0),
  golden_balls INTEGER NOT NULL CHECK (golden_balls >= 0),
  joined_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS star_legend_board_rank
  ON star_legend_board (score DESC, golden_balls DESC, trophies DESC, goals DESC);

ALTER TABLE star_legend_board ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON star_legend_board FROM anon, authenticated;

-- Verify (one row, true):
-- SELECT relname, relrowsecurity FROM pg_class WHERE relname = 'star_legend_board';
