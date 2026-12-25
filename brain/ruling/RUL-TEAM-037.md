---
id: RUL-TEAM-037
type: ruling
client: team
tags: [team]
status: live
date: 2026-12-25
source: "scripts/live-watch.mts:59-68"
summary: A change asked for in a live share goes live with the quick checks: the guards, the type check and the tests that use a changed file; every test runs once when the share is over.
---
Harry, 25 Dec 2026, asked to choose between about 9 and about 50 minutes: "Quick checks & video". For changes asked for in a live share only, after "push it live". Every other push keeps PRO-TEAM-001 (every test and a build first).

Measured: 57 to 107 seconds of checks for a one-line change, then about 7 minutes at Vercel. The risk Harry accepted: a problem those few tests can't see is live until the share is over. Then `node scripts/live-ship.mjs --after` runs every test on what went live, and the chat tells them at once if one fails.
Not sure about a change? Add `--full` to the `--ship` command: every test first.
