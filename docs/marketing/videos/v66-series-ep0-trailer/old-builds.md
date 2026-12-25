# The old versions of the game, run again and filmed (25 Dec 2026)

Every old version is still in the project's history, so nothing about July has to be drawn or remembered.

| Film (`.recordings/v66-old-builds/`) | Version | What you see |
|---|---|---|
| `2026-07-22 - the first match ever - 49s.mp4` | `89f1369ec`, 22 July 2026 | One whole match, 6-1. A box says SHOOT, you tap, it says GOAL. At 0:25.9 "West Ham United score! 65'": that is the dice, there is no other team |
| `2026-07-24 - goal from a tight angle, the keeper dives - 60fps.mp4` | `de8efac17`, 24 July 2026 | The keeper dives by stretching into an oval (from 2.0 s), then GOAL. The game's own sound is on it |

**How:** the version's files from GitHub into `/dev/shm/old/<name>`, our `node_modules` linked in, `next dev` on its own port, then `scripts/marketing/old-builds/first-match.mjs` or `july-goal.mjs` (frame by frame, phone size at 2x).

**What we changed in the old copy, all off screen:** the side menu waits for the page (it stopped the page loading), and the July goal copy tells the filming script where the ball is. Nothing that shows on screen was touched. The clubs come from today's list.

**Dates, from the history:** first website 27 Feb 2026, draft game 9 June, career game 22 July (16:13), first goalkeeper who dives 24 July.
