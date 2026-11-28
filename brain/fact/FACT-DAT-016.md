---
id: FACT-DAT-016
type: fact
client: dat
tags: [data]
status: live
date: 2026-11-28
source: "supabase/migrations/star_perf_sessions.sql:1-24"
summary: star_perf_samples.sql is RUN (the table is live, 28 Nov 2026); star_perf_sessions.sql (the speed test's kind, test_mode, events, summary columns) is PENDING (NOT RUN).
---
Until star_perf_sessions.sql runs, a speed test's 5-second samples still go in, but its events and summary rows get a 400 and stay on the phone (its card says "Kept on this phone"; Copy for Claude has everything). Run it in the Supabase SQL Editor after star_perf_samples.sql. Idempotent.
