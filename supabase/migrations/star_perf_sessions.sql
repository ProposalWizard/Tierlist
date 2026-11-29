-- CHANGES THE DATABASE. What: four new columns on star_perf_samples for the speed test (28 Nov 2026).
-- Why: Harry: "I don't like how our speed tester works - like it forces you to play each page - I want
-- to just play the game for say 10 mins and u save all findings needed - maybe have a guided/non guided
-- test". The speed test (lib/star/speedTestRun.ts) records ONE session while you play. Its normal
-- 5-second samples already fit this table (session_id = the test's id, "st-…"). What did not fit: the
-- things that happen at a moment (each hitch over 100 ms, each loading screen, each jump between
-- screens, quality changes, errors, memory) and the findings at the end. They go in as two new kinds of
-- row in the SAME table, grouped by session_id:
--   kind 'sample'  (the default: every row the speed recorder has ever written; nothing changes for them)
--   kind 'events'  up to 40 moments in the events column, one row every 30 s of a test
--   kind 'summary' the findings (grade, screens, slowest moments, loads, jumps) in the summary column,
--                  every 2 min and at the stop (the newest one wins: scripts/perf-report.mts --session)
--   test_mode      'free' or 'guided' on the test's own rows
--
-- Who writes: the same as before (team accounts and ?fps=1 phones), and only while a test runs.
-- Until this runs, the test's events and summary rows get a 400 (no such column): the phone keeps them,
-- the summary card says "Kept on this phone", and Copy for Claude still has everything. The 5-second
-- samples go in as before either way.
--
-- Size: a 10-minute test is about 20 events rows (≤ 5 KB each) and 5 summary rows (≤ 12 KB each), about
-- 0.15 MB. The existing nightly tidy (tidy-old-perf-samples, 30 days) removes them with the rest.
--
-- NOT RUN. Run in the Supabase SQL Editor AFTER star_perf_samples.sql. Idempotent — safe to re-run.

ALTER TABLE public.star_perf_samples ADD COLUMN IF NOT EXISTS kind      TEXT NOT NULL DEFAULT 'sample';
ALTER TABLE public.star_perf_samples ADD COLUMN IF NOT EXISTS test_mode TEXT;
ALTER TABLE public.star_perf_samples ADD COLUMN IF NOT EXISTS events    JSONB;
ALTER TABLE public.star_perf_samples ADD COLUMN IF NOT EXISTS summary   JSONB;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'star_perf_samples_kind') THEN
    ALTER TABLE public.star_perf_samples ADD CONSTRAINT star_perf_samples_kind CHECK (kind IN ('sample', 'events', 'summary'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'star_perf_samples_test_mode') THEN
    ALTER TABLE public.star_perf_samples ADD CONSTRAINT star_perf_samples_test_mode CHECK (test_mode IS NULL OR test_mode IN ('free', 'guided'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'star_perf_samples_events') THEN
    ALTER TABLE public.star_perf_samples ADD CONSTRAINT star_perf_samples_events CHECK (
      events IS NULL OR (jsonb_typeof(events) = 'array' AND jsonb_array_length(events) <= 60 AND pg_column_size(events) <= 12000)
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'star_perf_samples_summary') THEN
    ALTER TABLE public.star_perf_samples ADD CONSTRAINT star_perf_samples_summary CHECK (
      summary IS NULL OR (jsonb_typeof(summary) = 'object' AND pg_column_size(summary) <= 24000)
    );
  END IF;
END $$;

-- The browser may write the four new columns too (column grants add to the ones star_perf_samples.sql gave).
GRANT INSERT (kind, test_mode, events, summary) ON public.star_perf_samples TO anon, authenticated;

-- One test read back in order (scripts/perf-report.mts --session / --latest).
CREATE INDEX IF NOT EXISTS star_perf_samples_session_idx ON public.star_perf_samples (session_id, created_at);

-- ── Verify (READ ONLY) ────────────────────────────────────────────────────
-- select column_name, data_type from information_schema.columns
--   where table_name = 'star_perf_samples' and column_name in ('kind', 'test_mode', 'events', 'summary');
--   Expect four rows.
-- The newest speed tests:
--   select session_id, test_mode, min(created_at), count(*) filter (where kind = 'events') as event_rows,
--          count(*) filter (where kind = 'summary') as summaries, count(*) filter (where kind = 'sample') as samples
--   from star_perf_samples where session_id like 'st-%' group by 1, 2 order by 3 desc limit 10;
