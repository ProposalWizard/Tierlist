-- frequent_jobs_cron_v2_lighter.sql — the same two Supabase timers, called less often
-- (Mikey, 17 Dec 2026; FACT-DAT-018). NOT RUN YET: nothing here has been applied to the live database.
--
-- Why: the site was paused on Vercel's free plan because its 4 hours of function processor time ran out
-- (the last 30 days: 4h 3s of 4h). Both timers call a Vercel function, so every call costs processor time.
-- The schedule moved to Supabase on 20 Nov 2026, the work did not.
--
--   patch-notes-media-sync   every 5 minutes  →  every hour    (8,640 calls a month  →  720)
--   team-room-quarter-hour   every 15 minutes →  every 30 min  (2,880 calls a month  →  1,440)
--
-- What each change costs:
--   media-sync: the move of patch-note pictures into R2 finishes up to 12 times more slowly. It is a one-off job and
--     nobody waits for it; the admin card's button still runs a batch on demand. Once the card says it is finished,
--     this job can be taken away entirely:  select cron.unschedule('patch-notes-media-sync');
--   team-room-quarter-hour: the Patch, Bug and Today bots, and the sweep that answers a missed "@bot" message,
--     run every 30 minutes instead of 15. An "@bot" message is normally answered the moment it is sent; the sweep only
--     catches one that was missed (it looks back 10 minutes, so with a 30-minute gap a missed one can be left
--     unanswered: ask again). The Today bot's 09:00 ask and the patch announcements arrive up to 30 minutes late.
--     If that is too slow, leave this one at */15 and change only the media-sync line.
--
-- Same secret rule as frequent_jobs_cron.sql: the Authorization header reads 'cron_secret' from the Supabase Vault.
-- Safe to run again: it replaces the two jobs by name.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'patch-notes-media-sync') THEN
    PERFORM cron.unschedule('patch-notes-media-sync');
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'team-room-quarter-hour') THEN
    PERFORM cron.unschedule('team-room-quarter-hour');
  END IF;
END $$;

SELECT cron.schedule(
  'patch-notes-media-sync',
  '7 * * * *',
  $job$
    SELECT net.http_get(
      url     := 'https://knowitball.co.uk/api/admin/patch-notes/media-sync',
      headers := jsonb_build_object('Authorization', 'Bearer ' || s.decrypted_secret),
      timeout_milliseconds := 60000
    )
    FROM vault.decrypted_secrets s
    WHERE s.name = 'cron_secret';
  $job$
);

SELECT cron.schedule(
  'team-room-quarter-hour',
  '*/30 * * * *',
  $job$
    SELECT net.http_get(
      url     := 'https://knowitball.co.uk/api/cron/patch-bot',
      headers := jsonb_build_object('Authorization', 'Bearer ' || s.decrypted_secret),
      timeout_milliseconds := 30000
    )
    FROM vault.decrypted_secrets s
    WHERE s.name = 'cron_secret';
  $job$
);
