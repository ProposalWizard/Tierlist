# Brain index dat
ID | summary | tags
FACT-DAT-001 | [SUPERSEDED] star_tuning_notes.sql is PENDING: the table still does not exist live, so run this one again. | data
FACT-DAT-002 | [SUPERSEDED] star_xp_config.sql is PENDING, seen missing in the live database on 20 Oct 2026. | data
FACT-DAT-003 | star_casino.sql: DO NOT RUN; the casino stays on the phone with CASINO_ON_SERVER false. | economy,data
FACT-DAT-004 | Every other listed migration (draft, sofifa, security, star tables) is RUN, no action needed; full rows are in SESSION_LOG.md. | data
FACT-DAT-005 | star_xp_config and star_tuning_notes were run live on 23 Oct 2026 (Claude via the Supabase connector, Harry's yes); update_login_streak now only updates the signed-in player. | data
FACT-DAT-006 | The Supabase connector works in cloud Claude chats since 23 Oct 2026 (project cagkgfketucousksgtbk); CLAUDE.md's "Pending Setup" line saying cloud connectors fail is out of date for Supabase. | process,data
FACT-DAT-008 | Every History tab shows your career's seasons, then the real history before them (data/competition-history, loaded only when the tab opens), each season with winner, runner-up, final score, top scorer, top assister and player of the season. | career,rule,data
FACT-DAT-009 | Cloudflare R2 bucket kib-marketing folders: videos/, ledger/, patch-notes/<repo path>, library/, footage/kib/<code>/, backups/. | client-kib,data
FACT-DAT-010 | Nightly backup 03:00 UK copies the key tables to R2 backups/db/<day>/; the 08:00 UK limits post goes in #health. Both need CRON_SECRET. | data
FACT-DAT-011 | ops_limits.sql is PENDING; until run, the morning limits post cannot read the database and Storage sizes. | data
FACT-DAT-012 | Admin Videos recordings save to R2 first (recordings/<who>/), Drive is the copy; deleted after 30 days unless Keep is on; the link for Claude is /api/dev-recordings/watch. | admin,data
FACT-DAT-013 | Vercel's free (Hobby) plan allows timed jobs once a day only, so the every-5 and every-15 minute jobs run from Supabase pg_cron (patch-notes-media-sync, team-room-quarter-hour), with CRON_SECRET read from the Supabase Vault as 'cron_secret'. | team,data
FACT-DAT-014 | [SUPERSEDED] Vercel is back on the free Hobby plan since 23 Nov 2026 (Mikey switched from Pro); the frequent timed jobs run from Supabase and every Vercel cron is daily. | team,data
FACT-DAT-015 | [SUPERSEDED] star_perf_samples.sql is PENDING (NOT RUN); until it runs the speed recorder's Supabase inserts get a 404 and stop quietly, PostHog still gets them. | data
FACT-DAT-016 | star_perf_samples.sql is RUN (the table is live, 28 Nov 2026); star_perf_sessions.sql (the speed test's kind, test_mode, events, summary columns) is PENDING (NOT RUN). | data
FACT-DAT-017 | The server keeps a cloud career save unless an upload was built on it (HTTP 409 otherwise); STAR_SAVE_CHECK=observe or off is the way back; the Load Game list refreshes from the cloud. | career,data
FACT-DAT-018 | The free plan's function processor time ran out and the site was paused (17 Dec 2026); admin and team pages now ask the server every 3 minutes, only while the tab is on screen, not every 60 seconds (lib/slowPoll.ts). | admin,team,data
FACT-DAT-019 | Vercel is on the paid Pro plan again (its own team record says so, 25 Dec 2026); the frequent timed jobs still run from Supabase. | team,data
FACT-DAT-020 | Half an emoji or a zero character in a career makes the database refuse the whole save ("Empty or invalid json"). Every upload is cleaned; cut text with cutText, never slice. | career,rule,data
FACT-DAT-025 | Career save backups can live with the account once star_career_history.sql runs (PENDING); saves that won't open, a refresh mid match and the save bars each have one file. | career,data
FACT-DAT-026 | [SUPERSEDED] My careers (three looks of one saves screen) is built and OFF until Harry picks; one line in lib/star/myCareers/look.ts puts it in the game. How a save is kept did not change. | ui,career,data
FACT-DAT-027 | [SUPERSEDED] The careers page ("Choose your career") is ON and is the only saves screen; each card shows that save's own 3D player in front of his ground, drawn once and kept as a picture. How a save is kept did not change. | three-d,career,data
FACT-DAT-028 | Load career, Settings' Account and saves page and every message about a save share one look, Your ground (the ground behind, one bar, one card, one gold and one quiet button), written once in careers.css. Load career is the only saves screen. How a save is kept did not change. | ui,career,data
PRO-DAT-001 | Run a pending migration in the Supabase SQL Editor before touching the related features. | data
PRO-DAT-002 | Bug report? Use the supabase-bug-hunt skill: read the report and the player's save, compare normal saves, reproduce, fix the code. | data
RUL-DAT-001 | SQL for a person to run goes out as an artifact page (each file's name, one line on what it does, a Copy all button and the full text), never as links; build it with scripts/supabase/sql-page.py. | rule,data
RUL-DAT-002 | Every Supabase request Claude makes starts with a plain-English header in the SQL (READ ONLY or CHANGES THE DATABASE, What, Why) and the same lines in chat before the Allow box; changes wait for a yes. | process,data
