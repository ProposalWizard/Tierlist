-- LOOK ONLY. Not run yet. Changes nothing: two SELECTs, no names, no ids.
-- Card D3: before the save check is ever switched from "note it" to "block it"
-- (STAR_SAVE_GUARD=enforce in Vercel), whose saves would it have touched?
-- Paste into the Supabase SQL Editor and press Run, one at a time.
-- Needs supabase/migrations/star_save_guard.sql to have run. If the table is
-- missing it says "relation does not exist" and nothing else happens.

-- 1. How many players and saves, and which part of the save, in the last 30 days.
--    Only "cheat" findings are ever put back; "watch" ones never are.
SELECT f->>'field' AS part, count(*) AS saves, count(DISTINCT s.user_id) AS players, max(s.at)::date AS last_seen
FROM public.star_save_flags s, jsonb_array_elements(s.findings) f
WHERE s.at > now() - interval '30 days' AND f->>'level' = 'cheat'
GROUP BY 1 ORDER BY players DESC;

-- 2. The 20 latest money ones: what was sent, and the most the check allows.
--    A number only just over the limit is an honest player and a limit too tight.
SELECT s.at::timestamp(0) AS "when", f->>'was' AS before, f->>'now' AS sent, f->>'limit' AS most_allowed, f->>'why' AS why
FROM public.star_save_flags s, jsonb_array_elements(s.findings) f
WHERE f->>'level' = 'cheat' AND f->>'field' = 'money'
ORDER BY s.at DESC LIMIT 20;
