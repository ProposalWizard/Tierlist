-- PENDING. NOT RUN. Needs Harry's yes before anyone runs it (PRO-DAT-001).
--
-- Backups kept with the ACCOUNT, not only on one phone (cards D4 and D8,
-- 24 Dec 2026; first written 28 Nov 2026 as a plan). Settings → Saves →
-- Backups then shows them on every phone and computer the player signs in on.
--
-- Until this runs the game works exactly as today: backups stay on the
-- device, and the game asks the server once, hears "no table", and stops.
--
-- WHAT IS KEPT (star_careers itself holds only the newest copy of each slot):
--   1. Copies the game sends when it stops using one: the loser of "you have
--      two versions", the online copy you replaced from Saves, the save there
--      before you restored a backup, and a save you deleted.
--      (app/api/star/career/history/route.ts, lib/star/accountBackups.ts)
--   2. Copies the database keeps by itself (a trigger), so a very old open
--      page or a bug cannot lose one either: a different player written over
--      a career, the calendar going backwards, a deleted slot, and a save
--      that will not open being written over.
--
-- SIZE. The database is about 0.37 of 0.5 GB. Three limits, all below:
--   - the last 5 per account and slot
--   - 30 days
--   - 400 copies in the whole table. When it is full nothing more is kept
--     online until old ones pass 30 days; the device still keeps its own.
--   A save is 180 to 550 KB as text and is squeezed on disk. 400 copies is at
--   most about 100 MB if none of it squeezed, and nearer a third of that.
--   Check it any time with the query at the bottom.
--
-- SAFE BY DESIGN: the triggers can never stop a save. Anything that goes
-- wrong inside them is swallowed and the save carries on.
--
-- Run AFTER star_career_slots.sql (the triggers read star_careers.slot).
-- Safe to run twice. TO UNDO: the three DROP lines at the very bottom.

CREATE TABLE IF NOT EXISTS public.star_career_history (
  id          BIGSERIAL   PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot        SMALLINT    NOT NULL DEFAULT 1,
  kept_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- The words the game already uses for a device backup (lib/star/saveBackups.ts whyWords).
  why         TEXT        NOT NULL,
  -- The save exactly as it was.
  career      JSONB       NOT NULL,
  -- The save's own fingerprint, so the same copy is never kept twice.
  print       TEXT        NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX IF NOT EXISTS star_career_history_once
  ON public.star_career_history (user_id, slot, print);
CREATE INDEX IF NOT EXISTS star_career_history_kept_at
  ON public.star_career_history (kept_at);

-- Players read their own; nobody writes from the browser.
ALTER TABLE public.star_career_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.star_career_history FROM anon, authenticated;
GRANT SELECT ON public.star_career_history TO authenticated;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'star_career_history' AND policyname = 'own history read') THEN
    CREATE POLICY "own history read" ON public.star_career_history FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── The limits, whoever writes ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.star_history_before() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM star_career_history WHERE kept_at < now() - interval '30 days';
  -- Not the save's stamp (sync) or the server's own notes: they change on
  -- every upload of the very same career.
  NEW.print := md5((NEW.career - 'sync' - 'serverGuard')::text);
  IF EXISTS (SELECT 1 FROM star_career_history WHERE user_id = NEW.user_id AND slot = NEW.slot AND print = NEW.print) THEN
    RETURN NULL; -- kept already
  END IF;
  IF (SELECT count(*) FROM star_career_history) >= 400
     AND (SELECT count(*) FROM star_career_history WHERE user_id = NEW.user_id AND slot = NEW.slot) < 5 THEN
    RETURN NULL; -- the whole table is full
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.star_history_after() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM star_career_history h
  WHERE h.user_id = NEW.user_id AND h.slot = NEW.slot
    AND h.id NOT IN (SELECT id FROM star_career_history
                     WHERE user_id = NEW.user_id AND slot = NEW.slot
                     ORDER BY kept_at DESC, id DESC LIMIT 5);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS star_history_before ON public.star_career_history;
CREATE TRIGGER star_history_before BEFORE INSERT ON public.star_career_history
  FOR EACH ROW EXECUTE FUNCTION public.star_history_before();
DROP TRIGGER IF EXISTS star_history_after ON public.star_career_history;
CREATE TRIGGER star_history_after AFTER INSERT ON public.star_career_history
  FOR EACH ROW EXECUTE FUNCTION public.star_history_after();

-- ── Copies the database keeps by itself ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.star_keep_replaced_career() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  old_c  JSONB;
  new_c  JSONB;
  reason TEXT := NULL;
BEGIN
  BEGIN
    old_c := OLD.career;
    IF TG_OP = 'UPDATE' THEN new_c := NEW.career; END IF;
    -- A deleted slot keeps its last career out of sight; that is the copy.
    IF old_c->>'tombstone' = 'true' THEN
      IF new_c->>'tombstone' = 'true' THEN RETURN NEW; END IF;
      old_c := old_c->'last';
      reason := 'deleted';
    END IF;
    IF old_c IS NOT NULL AND jsonb_typeof(old_c) = 'object' AND old_c <> '{}'::jsonb THEN
      IF reason IS NOT NULL THEN
        NULL;
      ELSIF TG_OP = 'DELETE' OR new_c->>'tombstone' = 'true' THEN
        reason := 'deleted';
      ELSIF old_c->>'version' IS DISTINCT FROM '2' OR old_c->'player' IS NULL THEN
        reason := 'would not open';
      ELSIF old_c->'player'->>'firstName' IS DISTINCT FROM new_c->'player'->>'firstName'
         OR old_c->'player'->>'lastName'  IS DISTINCT FROM new_c->'player'->>'lastName'
         OR old_c->'player'->>'startYear' IS DISTINCT FROM new_c->'player'->>'startYear' THEN
        reason := 'a different career was saved here';
      ELSIF (new_c->>'season')::numeric * 1000 + coalesce((new_c->>'week')::numeric, 0)
          < (old_c->>'season')::numeric * 1000 + coalesce((old_c->>'week')::numeric, 0) THEN
        reason := 'an older copy was saved here';
      END IF;
      IF reason IS NOT NULL THEN
        INSERT INTO star_career_history (user_id, slot, why, career)
        VALUES (OLD.user_id, coalesce(OLD.slot, 1), reason, old_c);
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL; -- never stop a save
  END;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

-- AFTER, so a copy is only kept once the save itself has really gone in.
DROP TRIGGER IF EXISTS star_keep_replaced_career ON public.star_careers;
CREATE TRIGGER star_keep_replaced_career AFTER UPDATE OF career OR DELETE ON public.star_careers
  FOR EACH ROW EXECUTE FUNCTION public.star_keep_replaced_career();

-- ── How big is it? (look only) ──────────────────────────────────────────────
-- SELECT count(*) AS copies, pg_size_pretty(pg_total_relation_size('public.star_career_history')) AS size
-- FROM public.star_career_history;

-- ── TO UNDO ─────────────────────────────────────────────────────────────────
-- DROP TRIGGER IF EXISTS star_keep_replaced_career ON public.star_careers;
-- DROP FUNCTION IF EXISTS public.star_keep_replaced_career();
-- DROP TABLE IF EXISTS public.star_career_history;
