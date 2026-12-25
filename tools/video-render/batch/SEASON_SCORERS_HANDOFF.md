# HANDOFF: "Top scorers, one season, week by week"

Say to an AI in this repo: "Make the season top scorers video for <LEAGUE> <SEASON>." Made 24 Dec 2026 for the last 17 finished Premier League seasons (2009/10 to 2025/26) and 2026/27 so far.

Mikey is not a coder. Plain English. Say what you saw, measured or reasoned.

## What the video is
- 1080 x 1920, 30 fps. Purple background with moving streaks, "PREMIER LEAGUE 13/14" over "TOP SCORERS", Knowitball logo at the bottom.
- The five top scorers as rows: badge, bar in club colour with the goal count, white-edged tile with the face.
- White lines slide right to left in one steady stream, each with a yellow week tag (MW1, MW2 …). A ball flies in for every goal scored that week, the tile flashes, a yellow "+N" shows, rows swap places. Never a cut or reset between weeks.
- 0.75 s a week for a full season (1.1 s for part of a season). Weeks where none of them scored are skipped. Ends 1.2 s after the last goal.

## Rules
1. Goals come from the official Premier League feed. Every player's goals must add up to the official total, or stop.
2. A moved match counts in the week it was really played, so the race stays in date order.
3. Tie for fifth place: show six players. Never leave one out.
4. Player changed club in the season: badge, colour and photo change in that week (`move`).
5. Photo in the shirt of the club he played for that season. Face cut-outs all framed the same.
6. Rows start mixed up, the winner at the bottom. The thumbnail never gives the result away ("WHO FINISHED TOP?").
7. Sharp badges only (256 px or more); a dark badge gets a white edge or disc.
8. Our own sounds only.

## How
All in `tools/video-render/`:
- `batch/season_goals.py`: goals per week, checked against the official totals.
- `batch/season_faces.py`: face cut-outs. `CUT=birefnet-general` is finer but needs about 12 GB of memory.
- `batch/season_history.py <work> <year> <out>`: data for one finished season (clubs and transfers are listed at the top).
- `batch/season_scorers.py`: the season still being played.
- `tally/season.html` (the look), `tally/season_ev.mjs` (sound moments), `season_scorers.py sound`, `tally/render2.mjs`, `batch/season_thumb.py`. Make thumbnails one at a time, they share a temporary file.

- The "goal" notes climb over at most three octaves whatever the goal count (25 Dec 2026). Before that, notes past about 25 goals were too high to hear.

# PART 2: "Big 5 leagues" and "All competitions" (Mikey, 25 Dec 2026)

Say: "Make the big 5 top scorers video for <SEASON>, league goals only / all competitions." Made for 2011/12 to 2025/26 and 2026/27 so far, 32 videos.

## What counts
1. Men who scored while at a club in the Premier League, La Liga, Serie A, Bundesliga or Ligue 1 that season. Goals for a club outside those five do not count (Haaland at Salzburg in 2019/20, Ronaldo in Saudi Arabia).
2. "Big 5 leagues" = league goals only.
3. "All competitions" = league, domestic cups, super cups, Champions/Europa/Conference League, Club World Cup, and every goal for his country (World Cup, Euros, Copa, Nations League, qualifiers, friendlies).
4. A season runs 20 July to 19 July, so a summer World Cup or Euros belongs to the season that just ended.
5. Ties for fifth: show all of them, up to seven rows. More than that: drop the tied group (league 2018/19 shows four).
6. The yellow tag is the Monday of the week. Weeks where none of them scored are skipped. 0.75 s a week for league, 0.62 s for all competitions.

## Where the goals came from
- Club goals: a free, openly published match dataset, checked against FotMob's public season lists. Never read transfermarkt.com itself (its rules refuse AI tools).
- Country goals: UEFA's public match feed plus an open list of internationals, checked against RSSSF player lists.
- Hand corrections are in `w5_final.py`. Known dispute: Suarez 2016/17 is 29 (one goal on 1 March 2017 is an own goal in some sources).
- Faces: UEFA's season portraits (right shirt, right year). Missing ones: photos on club news pages. Vedat Muriqi's is cropped to the neck because no clean Mallorca photo was found.

## How
`batch/w5_*.py` in this order: cands, tot, merge, final (goals) then `w5_history.py plan`, `season_faces.py`, `w5_floor.py` (faces) then `w5_history.py build <year> <lg|all> <out>`, sound, `render2.mjs`, `season_thumb.py <dir> <jpg> <label> <question> <line 1> <line 2>`.
