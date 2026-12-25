-- LOOK ONLY. Not run yet. Changes nothing: one SELECT, no names, no ids.
-- Card D7: how many online saves would not open in today's game?
-- Paste into the Supabase SQL Editor and press Run.
--
-- The game opens a save when it says version 2 and has a player, a season
-- and a league list (lib/star/storage.ts). This checks the same basics, so
-- "opens" can still hold a few saves that are damaged deeper inside.
SELECT
  CASE
    WHEN career->>'tombstone' = 'true'                        THEN 'deleted (fine)'
    WHEN career IS NULL OR jsonb_typeof(career) <> 'object'   THEN 'NOT A SAVE'
    WHEN coalesce(career->>'version', '') <> '2'              THEN 'WON''T OPEN: save type ' || coalesce(career->>'version', 'missing')
    WHEN career->'player'->>'firstName' IS NULL               THEN 'WON''T OPEN: no player'
    WHEN jsonb_typeof(career->'season') IS DISTINCT FROM 'number' THEN 'WON''T OPEN: no season'
    WHEN jsonb_typeof(career->'careerStats') IS DISTINCT FROM 'object' THEN 'WON''T OPEN: no career numbers'
    ELSE 'opens'
  END                         AS what,
  count(*)                    AS saves,
  count(DISTINCT user_id)     AS players,
  max(updated_at)::date       AS last_played
FROM star_careers
GROUP BY 1
ORDER BY 2 DESC;
