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
