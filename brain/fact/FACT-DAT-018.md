---
id: FACT-DAT-018
type: fact
client: dat
tags: [admin, team, data]
status: live
date: 2026-12-17
source: "lib/slowPoll.ts:1-14"
summary: The free plan's function processor time ran out and the site was paused (17 Dec 2026); admin and team pages now ask the server every 3 minutes, only while the tab is on screen, not every 60 seconds (lib/slowPoll.ts).
---
What happened: Vercel's Hobby plan stopped the project ("Unpauses in 29d 16h"). Fluid Active CPU was 4h 3s of 4h over the last 30 days; FACT-DAT-013 had measured 1.5 h for 21 Oct to 19 Nov. Functions Storage was 9.97 of 10 GB, Deployment Storage 5.14 of 10 GB.

What is known: the per-route split was NOT measured. It needs Observability Plus (Pro), Hobby keeps 1 hour of logs, and a paused project has none. The causes below are read from the code (reasoned, not measured).

What changed (Mikey's branch, 17 Dec 2026):
- lib/slowPoll.ts: one poller for the admin and team pages (Team board, Admin home, Team room board, Publish, media-sync card): every 3 minutes, only while the tab is visible, and once more when you come back to the tab. It was every 60 seconds. Publish also ran its fast 10-second look all day whenever ANY post was scheduled, even for next week; now only for a post that is posting or due within 4 minutes.
- lib/patchNoteMedia.ts cronPauseAfter: the patch-note picture move (Supabase timer, every 5 minutes) waits an hour after a run with failures or one that copied nothing while files were left. Before, it retried a 40-second batch every 5 minutes for ever.
- supabase/migrations/frequent_jobs_cron_v2_lighter.sql: media-sync hourly, Team room bots every 30 minutes. NOT RUN: Mikey runs it, or asks.

Still open: 15 of the last 19 Vercel deployments are previews of the Harry branch, although vercel.json says only main deploys (why is unexplained; each deployment is about 0.5 GB of functions). Old deployments can only be deleted in the Vercel dashboard. Real player traffic (career saves, casino) is the other suspect and was not looked at. Hobby is for non-commercial use: Pro is the plan once ads or sales start (FACT-DAT-013).
