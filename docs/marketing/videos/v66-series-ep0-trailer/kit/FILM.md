> **FRAMING REPLACED 25 Dec 2026 (RUL-KIB-022).** Do not film or post from this. Facts and builds still hold; the plan is `docs/marketing/videos/DEVLOG-SERIES.md`.

# v66 filming guide: Episode 1, "I'm Making My Own Football Game (I Can't Code)"

Rewritten 25 Dec 2026 from the four devlogs we broke down (`docs/marketing/research/ref-breakdowns/SUMMARY-devlogs.md`).
16:9, about 5 to 6 minutes. The words are in `teleprompter.html` (22 lines, about 2 minutes 30 of talking). The old 90-second trailer is in `old-trailer/`.

## The idea in one line
Three mates, two who can't code, build a football game by talking to an AI. See it in July, see it today, then watch Harry play it and find the worst thing in it.

## What you do: about 45 minutes, one sitting
| # | What | How | Time |
|---|---|---|---|
| 1 | **To camera:** E02, E03, E03b, E10, E16 to E19 | DJI on a tripod, wide, at your desk with the game on the screen behind you. Read from the phone next to the lens. One long take: if you fluff a line, pause two seconds and say it again | 15 min |
| 2 | **Voice only:** E01, E04 to E09 (with E06b), E11 to E13 | Same seat, same mic, straight after | 10 min |
| 3 | **One full match, live:** E14, E15 | OBS records the screen, webcam or DJI on your face. Start a new career on the live site. We use 60 to 90 seconds of it, so stop on the ONE thing that really annoys you and point at it | 15 min |
| 4 | **Thumbnail picture** | Same seat, the game big on the screen behind you, hands up like "no idea" | 2 min |

No green screen for this one: the desk is the set. Send the files to the Drive folder.

## What we build
- **0:00 to 0:30:** a real goal from the game with no logo in front of it, then JULY and TODAY side by side with the dates.
- **The start:** all real. Every old version is still in the project's history, so we ran July's game again and filmed it: the first match ever (22 July) and the first goalkeeper who could dive (24 July). Nothing in this part needs ILLUSTRATION. Films: `.recordings/v66-old-builds/`. How: `old-builds.md`.
- **What broke:** three bugs. Each one freezes for 3 seconds with a red ring on the culprit, then the same ring on the fixed version.
- Captions, sound, the end screen, and the short (`../short.md`).

## The lines we checked
| Line | Fact | Where from |
|---|---|---|
| E04, E05 | Website in March, draft game in June, career game in July | `SESSION_LOG.md` |
| E06, E07 | The first match: a clock, a box that says SHOOT, and a dice before every chance to see if the other team had scored | The code of 22 July 2026 (commit `89f1369ec`), run again and filmed |
| E06b | The keeper's dive was a circle stretching into an oval | The game of 24 July 2026 (commit `de8efac17`), run again and filmed |
| E09 | 300 matches, 1.75 goals each | `SESSION_LOG.md`, 7 Aug |
| E11 | 34.4% of LONG shots blocked by a team-mate (tight angles were 11.2%) | patch note 0.3 |
| E12 | "looks like an ice rink" | patch note 0.2 |
| E13 | Centre back won the Golden Boot, listed as a striker | patch note 0.37 |

## Two lines only you can agree to
- **E17:** are you happy with strangers playing the live site the day it goes out?
- **E18:** will you really fix what they pick? If not, skip it.

## Why it is this shape
- All four devlogs show the game moving from the first frame. GAFFER 2 made people wait until 6:53 for the before and after; ours is inside 30 seconds.
- GAFFER's devlogs got 93k and 127k. His own career play-throughs got 1k to 8k. So the live match is short and about one bad thing.
- No money, no menus, no list of future features: that is where all four go flat.
