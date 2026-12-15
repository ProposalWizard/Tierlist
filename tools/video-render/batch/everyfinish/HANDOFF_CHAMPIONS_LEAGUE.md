# HANDOFF: "Every finish", CHAMPIONS LEAGUE version

STATUS: NOT BUILT YET. There is no Champions League "every finish" video and no perfected version. This file says what is known so the next AI does not guess.

What Mikey has said (15 Dec 2026): Champions League is a different style from the league version, because it gets its own background. The league version (see HANDOFF_LEAGUE.md) is the same for the Premier League and the Bundesliga.

What exists to build from:
- The look of our Champions League videos: deep blue background with a faint star-ball and stars (made by `batch/ucl/make_bg.py`, file `batch/ucl/bg.png`). Picture on the Video Board: ef-cl-style.jpg (from the "Champions League top scorer" video, a different video, shown only for the look).
- The league generator (`batch/everyfinish/make.py` and `tally/rows_finish.html`) already accepts a background picture (`bgImg` in the data). It draws the picture first, then the red gradient on top, so the Champions League version needs a small template change (a `theme: "ucl"` that skips the gradient). Do that only after Mikey agrees.

Questions Mikey must answer before anyone builds it (do not guess):
1. What does a row mean? Options: furthest round reached each season (winner, final, semi-final, quarter-final, last 16, group or league phase, did not qualify) or knockout result only.
2. Which years? 2001 to 2026 like the league version, or since 1992/93?
3. Years the club did not qualify: an empty row, or a short bar with "DNQ"?
4. Where do the data come from? Suggested: the club's Wikipedia "List of <club> seasons" page, cross-checked against the UEFA site.

When it is built and Mikey says it is perfect, replace this file with a full handoff in the same shape as HANDOFF_LEAGUE.md and add a real screenshot.
