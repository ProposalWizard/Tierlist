# HANDOFF: "Matchweek score predictions, ten games at once"
Approved by Mikey, 31 Dec 2026: "has also now been perfected". Locked: do not change the look, layout or timing unless Mikey asks.

## Prompt to paste into a new chat
> Make the matchweek score predictions video for the next Premier League matchweek. Read tools/video-render/batch/matchweek/README.md and follow it exactly: find the fixtures yourself, show me them and ask what I want to put in, simulate whatever I leave out, make the video and thumbnail, look at the stills, send me both, then update the Video Board, Cloudflare and the Hub.

Mikey only needs to say "do the predictions video" or "matchweek 20 predictions".

## Steps
1. **Find the fixtures.** `python3 tools/video-render/batch/matchweek/matchweek.py new 20` (no number = the next week to start). It writes `lists/mw20.txt` with `?-?` for every score and prints the games and the deadline.
2. **Ask Mikey ONCE, before making anything.** Show the ten games with UK times and the deadline, then ask: "Do you want to put anything in for these games? Scores, goal times, red cards, a theme. Anything you leave out I'll simulate." Then stop and wait.
   - "Just simulate it" / "you decide": go straight on.
   - If Mikey already gave scores or said to simulate in the request, do not ask again.
3. **Put his answers in the list.** Leave `?-?` where he said nothing.
```
Matchweek 19
Dates 1 - 3 JAN
Theme newyear          (optional: xmas or newyear; leave the line out for the plain look)

Brighton 2-3 Man United
  Man United: goal 1-5, goal ?, goal 80-90     a stretch, any time, a stretch
  Brighton: red ?                              a red card at any time
Arsenal 2-1 Ipswich
  Arsenal: goal ?, goal 90+3                   an exact minute
Leeds ?-? Everton                              simulated
```
   What he says -> what to write: "within the first 7 minutes" = `goal 1-7`; "all three in the last 15" = three times `goal 76-90`; "last 25" = `goal 66-90`; "one in each half" = `goal 1-45, goal 46-90`; "equalise at 22" = `goal 22`, and give the other side a goal in `1-20`; "win it late" = the last goal. Also `pen`, `og`, `yellow`, `sub`. An own goal goes under the team that GETS the goal. If he corrects himself, the last thing he said counts. If you give a game any card or sub, none are made up for that game.
4. `bash tools/video-render/batch/matchweek/make.sh tools/video-render/batch/matchweek/lists/mw20.txt .recordings/mw20p`. A bit over a minute. It stops in plain words if the goals and the score do not agree.
5. **Check.** Read `check.txt` against every single thing Mikey asked for. Look at `sheet.jpg` and `thumb.jpg`. The goal line it prints should say closest two about 0.9 s or more.
6. **Send** `video.mp4` and `thumb.jpg` in the chat with a table: game, score, what happens. Say which scores were simulated and that open minutes, cards and subs are made up. Say it was checked by eye and not heard.
7. `python3 tools/video-render/batch/matchweek/matchweek.py ship tools/video-render/batch/matchweek/lists/mw20.txt .recordings/mw20p`, then the live Video Board, the Hub ("Matchweek 20 Score Predictions", short, Mikey, review; a new version if it is there already), commit and push: same as step 5 in `../matchresults/README.md`. It must be posted before the first kick-off. Nothing is posted without Mikey's yes.

## World version: big games from any league (Mikey, 31 Dec 2026)
Mikey names up to ten games. Same video, same steps, ask once in the same way.
1. `matchweek.py world lists/world-<first date>.txt "Brighton v Man United" "Espanyol v Barcelona" ...` in the order for the screen, top first. It looks up who is really at home, the days and UK times, and the deadline. If Mikey had home and away the wrong way round, use the real one and say so.
2. Header reads WORLD FOOTBALL / SCORE PREDICTIONS / BIG GAMES • dates (lines `League` and `Week` in the list).
3. A Premier League game Mikey already predicted that week keeps the same score and minutes in both videos.
4. Clubs outside the Premier League are in `world.py` (name, colour, league); a new club or league is one line there. Look at its badge on the dark blue: too dark = turn on the white edge.
5. Each league is simulated from its own results this season. Hub title "World Score Predictions, <dates>".

## How the simulation works
Scores: goals for and against of every club this season, newer games count more, plus the home edge. It draws likely scores, not always the same ones, and the week as a whole has to look like a real week (home wins, draws, goals). Checked over 380 games: 44% home, 21% draw, 35% away, 2.8 goals a game (the real season: 41 / 29 / 30, 2.8). Same week = same scores until new results come in.
Open goal minutes: spread so one lands about every second, never two at once, never close together in one game (Mikey, 31 Dec 2026: "flow nicer").

## What the video is (locked)
- 1080 x 1920, 30 fps, about 52 s. "PREMIER LEAGUE / SCORE PREDICTIONS / MATCHWEEK 19 • dates". Block of games centred, x 92 to 988 (Mikey, 29 Dec 2026). Do not move it.
- 0 s badges rush together game by game, bang, and fly to their places; clock starts at 0.5 s, 2.13 match minutes a second; half time 2 s; full time tags run down the list, losers fade, then "WHAT ARE YOUR PREDICTIONS? COMMENT BELOW".
- The graph is who is on top (green home, blue away). It is made up: it builds before every goal. Never call it real data.
- A goal: net over the score, the number flips green, sparks, crowd cheer. A red card: the card flashes red and shakes.
- After the last added-time goal there are always two more minutes, so a late winner gets its moment.
- Sound: our own crowd, net, cheers and whistles. No music.
- Thumbnail: badges and "? - ?". Never a score.
- Ten games at most. Moved games: it says so; ask Mikey if there are more than ten.

## Themes (only when Mikey asks, or offer one when the date fits)
- `xmas`: lights, snow, trees, snow on the cards.
- `newyear`: fireworks only while the games come up and again from the full-time whistle, never during the matches (Mikey, 31 Dec 2026), London skyline, gold confetti and trim, "HAPPY NEW YEAR 2027" garland (`Year 28` in the list changes it).

## Files
`world.py` (clubs of other leagues), `matchweek.py` (fixtures, simulation, spacing, checks, sound, shipping), `../../tally/mwsim.html` (drawing), `make.sh`, `thumb.mjs`, `lists/` (every week made; `mw19.txt` is the model).
Results after the games: `../matchresults/README.md`.
