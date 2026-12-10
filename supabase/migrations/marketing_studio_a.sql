-- RUN 10 Dec 2026 on the live database (Tierlist Football, cagkgfketucousksgtbk) by a Claude chat for Harry; checked: 4 new columns, draft status allowed, the 5 existing posts unchanged.
-- CHANGES THE DATABASE. What: Marketing Studio phase A (Harry, 10 Dec 2026; the "Marketing Studio plan" page, v4).
--   publish_keys            chat keys made on Marketing → Accounts. Only a scrambled copy (SHA-256) of each key is
--                           kept, with the last 4 characters to tell keys apart, the spaces it may open, and when it
--                           was switched off. The key itself is shown once and never stored.
--   marketing_videos.code   the Knowitball video code (KIB-001 | 261210 | f:SH | …; lib/publish/code.ts, FACT-KIB-021).
--   publish_posts.code      the same code on every post, so every app's numbers join on it.
--   publish_posts.options   per-app extras: YouTube Short or long video, thumbnail, YouTube's own go-live time,
--                           Instagram cover.
--   status 'draft'          a post a chat prepared and nobody has pressed Post or Schedule on yet. The 5-minute timer
--                           only takes 'scheduled' and 'posting', so a draft never goes out by itself.
--
-- SAFE: adds one table and three columns, widens one list of allowed values. Changes no existing row. Can be re-run.
-- Run it once in the Supabase SQL Editor (paste all of it, press Run).

CREATE TABLE IF NOT EXISTS public.publish_keys (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,                       -- "Harry's chats"
  key_hash        text NOT NULL UNIQUE,                -- SHA-256 of the key, hex
  key_hint        text NOT NULL DEFAULT '',            -- last 4 characters, to tell keys apart on the page
  spaces          text[] NOT NULL,                     -- which spaces it opens: any of football, content, kib
  created_by      text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_used_at    timestamptz,
  switched_off_at timestamptz                          -- set = the key no longer works
);
ALTER TABLE public.publish_keys ENABLE ROW LEVEL SECURITY;   -- server only: no policies, the browser reads nothing

ALTER TABLE public.marketing_videos ADD COLUMN IF NOT EXISTS code text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS marketing_videos_code ON public.marketing_videos (code) WHERE code <> '';

ALTER TABLE public.publish_posts ADD COLUMN IF NOT EXISTS code    text  NOT NULL DEFAULT '';
ALTER TABLE public.publish_posts ADD COLUMN IF NOT EXISTS options jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX IF NOT EXISTS publish_posts_code ON public.publish_posts (code) WHERE code <> '';

ALTER TABLE public.publish_posts DROP CONSTRAINT IF EXISTS publish_posts_status_check;
ALTER TABLE public.publish_posts ADD CONSTRAINT publish_posts_status_check
  CHECK (status IN ('draft', 'scheduled', 'posting', 'done', 'partial', 'failed', 'cancelled'));

-- Check: this should list publish_keys, and code + options on publish_posts.
SELECT table_name, column_name FROM information_schema.columns
 WHERE table_schema = 'public' AND ((table_name = 'publish_keys' AND column_name = 'key_hash')
    OR (table_name IN ('publish_posts', 'marketing_videos') AND column_name IN ('code', 'options')));
