-- CHANGES THE DATABASE. What: one new small table, mb_saves: one row per account with
-- their Mo and Barry worlds and characters. Why: progress was only kept in the browser,
-- so another browser or a cleared phone started from nothing (Mikey, 28 Dec 2026).
-- Nothing existing is changed or deleted. Safe to run twice.
-- Until it runs the game still works and keeps everything on the device.
CREATE TABLE IF NOT EXISTS public.mb_saves (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  save       JSONB NOT NULL CHECK (pg_column_size(save) < 300000),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.mb_saves ENABLE ROW LEVEL SECURITY;
-- Each player reads and writes only their own row.
DROP POLICY IF EXISTS mb_saves_own ON public.mb_saves;
CREATE POLICY mb_saves_own ON public.mb_saves FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
REVOKE ALL ON public.mb_saves FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mb_saves TO authenticated;
