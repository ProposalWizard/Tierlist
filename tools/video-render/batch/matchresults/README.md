# HANDOFF: "Matchweek: fixtures, results, new table"
Approved by Mikey, 31 Dec 2026: "I'm very happy with this kind of video ... make this a perfected type". Locked: do not change the look or the timing unless Mikey asks.

## Prompt to paste into a new chat
> Make the matchweek results and new table video for the newest finished Premier League matchweek. Read tools/video-render/batch/matchresults/README.md and follow it exactly: fetch the results and table yourself, check them, make the video and thumbnail, look at the stills, send me both, then update the Video Board, Cloudflare and the Hub.

Mikey only needs to say "do the results video" or "do the matchweek 19 table video". Ask for nothing: no scores, no table.

## Steps
1. `bash tools/video-render/batch/matchresults/make.sh .recordings/mw19r 19` from the repo root. Leave the number out for the newest finished week. About 35 seconds. It makes `video.mp4`, `thumb.jpg` and `sheet.jpg` (twelve stills).
   - "STOP: matchweek N is not finished": tell Mikey which games are left. Offer the last finished week. Never make up or guess a score.
   - Any other STOP: tell Mikey in plain words. Do not switch the check off.
   - NOTE lines (moved game, points taken off): repeat them to Mikey.
2. Look at `sheet.jpg` and `thumb.jpg`: ten games, right scores, names not cut, both tables whole, arrows at the end. Compare a few scores with the list printed in step 1.
3. Send `video.mp4` and `thumb.jpg` in the chat. Say it was checked by eye and not heard.
4. `python3 tools/video-render/batch/matchresults/matchresults.py ship .recordings/mw19r` (preview, card, thumbnail sheet, Cloudflare, board page).
5. By hand: update the live Video Board (slug 1869511e-142c-4ce1-af00-4e6d7b4f1ad9, only the files `ship` names); Hub `save_video` "Premier League Matchweek 19 Results And New Table" (short, Mikey, review, note with Why / Now / Next / Files), then `upload` for version and cover; commit and push. If the week is already in the Hub, add a new version, not a new video. Nothing is posted without Mikey's yes.

## What the video is (locked)
- 1080 x 1920, 30 fps, 25 s for ten games. Purple with moving streaks, "PREMIER LEAGUE 26/27", Knowitball logo at the bottom.
- 0 s: ten fixture cards slide in with day and UK time. 1.15 s: the first card flips to its score, then one every 0.42 s. The losing side fades.
- 1.35 s after the last flip the old table slides in (RUL-KIB-012).
- Then 1.5 s a game, in the order they were played: the two clubs light up (green won, yellow drew, red lost), the points tick up, the rows move.
- "THE NEW TABLE" with places gained and lost. Ends 1.2 s after the last arrow (RUL-KIB-009).
- Thumbnail: badges with "?" and "WHO MOVED UP?". Never a score.
- Our own sounds only.

## Where the facts come from
- Scores, dates, badges: the official Premier League feed (`pl_table.py`).
- Second check: FotMob's public table page. Every score played so far and every row of the table must be the same in both, or it stops. Never read FotMob's `/api`, football-data.co.uk, BBC or ESPN.
- Order: points, goal difference, goals scored. If FotMob puts level clubs in another order it stops.
- Postponed game: left out, with a note, and the label reads "AFTER MATCHWEEK 19" because clubs have played different numbers. Moved-in games: up to 12 cards fit.
- Points taken off a club are counted in both tables.

## New season
Add the promoted clubs' short name and line colour to `C` in `pl_table.py` (it stops and names them). The "26/27" changes by itself.

## Files
`make.sh`, `matchresults.py` (facts, checks, shipping), `test_matchresults.py <work>` (breaks the data on purpose; run after any change), `../pl_table.py` (club names, sound, thumbnail), `../../tally/plweek.html` (drawing and timing).
Other matchweek type: score PREDICTIONS before the games are in `../matchweek/README.md`.
