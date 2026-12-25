# How Episode 1's footage was filmed (25 Dec 2026)

Every old picture is **the game or the site as it was saved on that day, started again and filmed**. Tag: the true date and "that version, run again". Copies live in `/dev/shm/old`, one at a time; the live game's code is never touched. The filmer, the server and three of the copies are the shorts' own (`../../../v81-devlog-shorts/build/film/`, read that README first).

Make a copy: `python3 ep1_copy.py <name>`. Start it: `old_serve.sh start <name> [page]`. Film: `film.sh <clip> <script> <save> [pictures a second]`, with the settings below in front. The commands were each run on their own; there is no one-go script.

| Clip | Line | Version | Settings |
|---|---|---|---|
| `e01-goal` | E01 | today | `PAGE=v81 KIND=volley CS=53 MATCH=3 WAIT=10 N=185 DX=-38 DY=62 DSF=5 CRF=16`, `volley.mjs`, `save-star.json`, 60 |
| `e01-video`, `e03-video` | E01, E03 | today | `TRACK=<the goal's own recording> STYLE=broadcast VAR=1 STEP=1 SCALE=3 node goal_video.mjs <out>` (E03: `VAR=0`): the goal video today's game makes of that same goal, from the game's own recording of it |
| `e03-today` | E03 | today | `PAGE=v81 KIND=tight_angle CS=870 GX=40.3 POW=.85 CX=.35 CY=-.2 MATCH=3 PRE=24 DRAG=30 HOLD=26 N=170 DSF=5 CRF=16`, `now_shot.mjs`, 60, on `save-w4.json` (`save_match.py`: the same career, week 4 next). Angle and kick picked to match the July film |
| `e04-march` | E04 | `eeeae0f79`, 21 Mar | `node march_faceless.mjs <out> <pictures> [port]` |
| `e05-june` | E05 | `55e39577b`, 30 Jun | `node june_faceless.mjs <out> <pictures> [port] [seed 6]` |
| `e05-home` | E05 | today | `PAGE=v81home DSF=4 BEFORE=110 N=130 WAIT=5000 CRF=16`, `home.mjs`; `mk-bottom.mts.txt` makes the save: a new career at a club in the lowest league you can start in |
| `e05-ball` | E05 | today | `PAGE=star-retirement-dev DSF=4 N=126 FROM=0.8`, `golden_ball.mjs`, `save-star.json` |
| July films | E03, E06, E06b, E07 | `89f1369ec`, 22 Jul and `de8efac17`, 24 Jul | `../../old-builds.md` |
| `e08-pass`, `-run`, `-save` | E08 | `33f75be09`, 19 Aug | `august.mjs`, `PAGE=v81 WAIT=1500 HOLD=14 DSF=4 CRF=16` with: pass `MATCH=1004 M=1 POW=.5 PRE=30 N=165`; run `MATCH=1012 TX=34 TY=14 POW=.6 PRE=30 N=150`; save `MATCH=1002 TX=35 POW=.8 PRE=20 N=130` (the save is not in the film: the run's own shot is saved) |
| `e09-*` | E09 | `33f75be09`, 19 Aug | `august_auto.mjs`, `PAGE=v81 MATCH=<number> N=250 STEP=6 DSF=1.5 CRF=19`: a script plays whole matches. The number in the name is the match |
| `e11-old` | E11 | `15fd6a297`, 21 Sep | the shorts' `real_long.mjs`, `save-mates.json`, `PRE=36 HOLD=12 N=110 DSF=4 MATCH=21210`; `e11-oka` 30493, `e11-okb` 31494 (found by `scan_mates.mjs`) |
| `e11-now` | E11 | today | `DSF=5 KIND=long_range CS=99 GX=37 POW=1 CX=.1 CY=-.3 MATCH=3 PRE=10 DRAG=20 HOLD=10 N=150`, `save-star.json` |
| `e12-old`, `e12-now` | E12 | `4f3ce12de`, 21 Sep; today | the shorts' `real_goalie.mjs`, `SEED=1234 PRE=24 QUIET=1,2 DSF=4` (today: `PAGE="v81?scene=goalie"`): the same shot in both |
| `e13-old` | E13 | `b08c900ef`, 8 Oct | the season awards after a season that version played by itself (career 188, season 7) |
| `e13-now` | E13 | today | the same list (career 188, season 2) |

## What the copies change
Listed at the top of `ep1_copy.py` and `old_copy.py`. Nothing in them moves a player, a ball or a rule.

**March and June: we changed the pictures and nothing else.** The players' photos are the site's own grey silhouette, with the man's surname under it (`faceless.py`). The names come from the site's own data or the first film script's notes, never from a face. Four men in March's tray have no name in the data, so they stand there without one; none of them is moved. The copy also does not add a view to the live site's counter, and the mouse arrow is ours.

**September (E11).** The heads are that day's own stand-in faces, not photos of real players.

**October (E13).** Every face is the game's grey silhouette. "He plays: centre back" and "the game said: striker" are read out of that version's own save (`positions: CB`, `position: ST`).

## What is ours in the picture
- E07: the dice. Marked ILLUSTRATION. The empty pitch, the clock and "West Ham United score!" are the real match of 22 July.
- E09: eight filmed matches, each shown many times to fill 300 places, and the picture says so. The 300 and the 1.75 are from our notes of 7 August 2026 (`SESSION_LOG.md`), not from these eight.
- E12: the speech bubble. The words are the real bug report of 22 September (`SESSION_LOG.md`).
- E05: the game calls the prize the Golden Ball. Harry's line says Ballon d'Or.
- E11, MEASURED: in that version a team-mate stood in the way of 34.3% of long shots (note: 34.4%). Today 0 of 1,499.

The sound: the game's own files in `public/sfx`. The crowd is only on real match pictures. No music.
