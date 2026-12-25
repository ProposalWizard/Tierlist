# The old versions of the game, run again and filmed (25 Dec 2026)

Every old version is still in the project's history, so nothing about July has to be drawn or remembered.

| Film (`.recordings/v66-old-builds/`) | Version | What you see |
|---|---|---|
| `2026-03-21 - the website, ranking United's most expensive signings.mp4` | `eeeae0f79`, 21 March 2026 | The site was called Tierlist Maker. Seven United signings go into tiers, one after another. For line E04 |
| `2026-06-30 - the draft game, one spin (Liverpool 2019-20).mp4` | `55e39577b`, 30 June 2026 | SPIN, the reel stops on Liverpool 2019/20, Van Dijk is picked. For the first half of E05 |
| `2026-07-22 - the first match ever - 49s.mp4` | `89f1369ec`, 22 July 2026 | One whole match, 6-1. A box says SHOOT, you tap, it says GOAL. At 0:25.9 "West Ham United score! 65'": that is the dice, there is no other team |
| `2026-07-24 - goal from a tight angle, the keeper dives - 60fps.mp4` | `de8efac17`, 24 July 2026 | The keeper dives by stretching into an oval (from 2.0 s), then GOAL. The game's own sound is on it |

**How:** the version's files from GitHub into `/dev/shm/old/<name>`, our `node_modules` linked in, `next dev` on its own port, then one of the four scripts in `scripts/marketing/old-builds/` (frame by frame, the clock is ours, so nothing stutters).

**What we changed in the old copies, all off screen:** the side menu waits for the page (it stopped the page loading), opening the tier list does not add a view, the July goal copy tells the filming script where the ball is, and the June spin is seeded so it lands on the same club every time. Nothing that shows on screen was touched, except the white mouse arrow we draw in March and June. The players, pictures and clubs come from today's database.

**Dates, from the history:** first website 27 Feb 2026, tier list site 1 March, draft game 9 June, career game 22 July (16:13), first goalkeeper who dives 24 July.
