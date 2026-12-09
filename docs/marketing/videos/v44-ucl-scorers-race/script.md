# v44 · 003 Champions League all-time top scorers, the race

Harry, 9 Dec 2026 (voice note): "the top five Champions League goalscorers ... already on the screen with their names. Then the goals from that season that have been scored by the top five pop up on the right, push into them and their number goes up ... If a new player arrived into the top five ... that person just drops out of the screen and Adriano comes onto the screen ... start it around 98, 99 ... you'll see Ronaldo pop up. You'll see Messi pop up."
Harry, 9 Dec (via main): the data rule as briefed; the SKIN is v35 "last to stay wins the UCL" (500k views). Then, on the stills: "does it look exactly like the serie a trophies one? I liked the players being a bit bigger and then the goals coming in from the side" -> v30's layout and motion (question on top, big season, rows straight under; rows glide past each other; newcomer rises from below and fades in), bigger faces (188 px), v35's Champions League skin kept.

## What it is
- A running total of Champions League goals, the top 5 after every season. The race starts in 1998-99; every goal from 1992-93 to 1997-98 is already counted in, so the opening board is the true all-time top 5 at that point.
- Title: "WHO HAS SCORED THE MOST / CHAMPIONS LEAGUE GOALS?", then the season ("1998-99 SEASON").
- Each season: for every top-5 player who scored that season, a white "+N" token with a ball pops up at the right edge (never past x 1030). It flies in from the side into the end of his bar, a ring pops, the bar grows and the number ticks up. Then the rows re-sort the v30 way. A newcomer rises from below 5th and fades in. The man he passes sinks and fades out. A pink "IN: ... OUT: ..." line (v35's OUT style) sits under the board.
- Holds of 1.2 s on the big moments: Raúl takes first (1999-00), Messi enters the top 5 (2011-12), Ronaldo enters (2012-13), Messi takes first (2014-15), Ronaldo takes first (2015-16), Mbappé enters (2026-27 so far). A leader change gets a white flash.
- End: "ALL-TIME TOP 5 · 2026-27 SO FAR", then "WILL ANYONE EVER CATCH RONALDO?" / "COMMENT BELOW". No confetti (main: it read as glitch pixels). Every "+N" is gone before the end board holds.
- On screen, small: "GOALS SINCE 1992-93" and "Champions League era, from 1992-93. Qualifying not counted."

## The story the data tells (top 5 after each season)
| Season | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| start (to 1997-98) | Del Piero 20 | Litmanen 17 | Simone 17 | Romário 12 | Stoichkov 10 |
| 1999-00 | Raúl 21 | Del Piero 20 | Rebrov 20 | Jardel 19 | Litmanen 18 |
| 2004-05 | Raúl 49 | van Nistelrooy 42 | Henry 36 | Del Piero 34 | Shevchenko 34 |
| 2011-12 | Raúl 71 | van Nistelrooy 56 | Messi 51 | Henry 50 | Shevchenko 48 |
| 2012-13 | Raúl 71 | Messi 59 | van Nistelrooy 56 | Henry 50 | Ronaldo 50 |
| 2014-15 | Messi 77 | Ronaldo 77 | Raúl 71 | van Nistelrooy 56 | Henry 50 |
| 2015-16 | Ronaldo 93 | Messi 83 | Raúl 71 | van Nistelrooy 56 | Henry 50 |
| 2019-20 | Ronaldo 130 | Messi 115 | Raúl 71 | Lewandowski 68 | Benzema 65 |
| 2026-27 so far | Ronaldo 140 | Messi 129 | Lewandowski 109 | Benzema 90 | Mbappé 76 |

Kane (58) and Haaland (63) never get into the top 5. Haaland is 7th and Kane 8th now. Mbappé passes Raúl (71) this season.

## Data and sources
- **Every scorer, every season:** Transfermarkt, "UEFA Champions League top scorers", every page of every season from 1992-93 to 2026-27, read 9 Dec 2026 (`fetch_season_lists.py`). This is Transfermarkt's main competition "CL". The qualifying rounds are its own competition ("CLQ"), so they are not counted. The raw lists are in `.recordings/v44/tm/`, not in git.
- **The players who matter:** everyone who was ever in the top 8, or level with 8th, after any season (41 players, including the 18 who are ever on screen). That is enough to be sure of the top 5 every season.
- **Re-added match by match:** Transfermarkt's game log for each of those 41 players (`fetch_game_logs.py`, `.recordings/v44/ce/`). Every per-season total matches the season lists, with 0 differences.
- **Level on goals:** whoever got to that total first stays above, by the date of his match (from the game log). Ties that change who is on the board: 1998-99 (Romário stays above Rebrov and Inzaghi on 12), 2000-01 (Del Piero and Rebrov stay above Shevchenko on 20), 2008-09 (Inzaghi stays above Del Piero on 42), 2012-13 (Henry stays above Ronaldo on 50; both are on the board). Order-only ties: 2013-14 Messi above Ronaldo on 67 (12 Mar v 24 May 2014), 2014-15 Messi above Ronaldo on 77 (6 May v 13 May 2015), 2021-22 Lewandowski above Benzema on 86. All are listed in `data.json` → `checks.ties_at_the_top`.
- **Check 1, final totals:** Wikipedia "List of UEFA Champions League top scorers" (as of 8 December 2026), read 9 Dec 2026. **All 46 Champions League-era players on it match exactly** (Ronaldo 140, Messi 129, Lewandowski 109, Benzema 90, Mbappé 76, Raúl 71, Haaland 63, Kane 58, Müller 57, van Nistelrooy 56 ...). Left out of this check: the European Cup-era players (Di Stéfano and others) and Papin, whose Wikipedia total includes pre-1992 goals.
- **Check 2, each season:** the top scorer of every season matches Wikipedia's "Top scorers by season" table (42 of 42 rows).
- **2026-27:** "so far", as of 9 Dec 2026 (Mbappé 76 on both sources).
- Rebuild the data: `python3 build_data.py` (reads `.recordings/v44/`, writes `data.json`).

## Look and sound
- v35's Champions League look, reused in the template's new tally mode (`_template-race/tally.py`): royal blue into navy, the faint starball, white stars, Poppins ExtraBold, pale-blue accents, the pink OUT line, film grain, and the Knowitball logo.
- Bar colours and the club name under the bar: the club he has scored the most Champions League goals for, up to that season. So the end board reads Ronaldo REAL MADRID (105), Messi BARCELONA, Lewandowski BAYERN, Mbappé PSG.
- Faces: clean circles, no outline, the head on a soft club-colour gradient. Every player who is ever on screen has a real face:
  - Our self-hosted SoFIFA portraits: Ronaldo, Benzema, Lewandowski, Mbappé, Henry (FIFA 08) and Shevchenko (FIFA 08).
  - Messi: the Barcelona cut-out photo v32 and v43 already use (`.recordings/statics/photos/cut_messi.png`), cropped to the head (main 9 Dec: the Commons thumb didn't read as Messi; there is no SoFIFA portrait of him in our store, as id 158023 has none). It is a press-style photo, not free-licensed, so it stays in `.recordings`.
  - Wikimedia Commons photos with the head cut out by rembg (`cut_faces.py`, nudges in `.recordings/v44/faces/cut_adjust.json`): Raúl, Del Piero, van Nistelrooy, Inzaghi, Kluivert, Litmanen, Simone (his only free photo has sunglasses), Romário, Stoichkov, Rebrov and Jardel. Each thumb is the Wikipedia page image at 330 px; the page links are in `.recordings/v44/faces/wiki/urls.json`. These are CC/free-licensed photos and need credit if asked.
- Sound: v35's own sounds made in numpy. A marimba note when each token lands (higher for higher ranks). A bubble pop and a climbing bell when someone enters. A real cinematic impact, a thump and a bell chord when the leader changes. A ding and a thump when Ronaldo, Messi or Mbappé enter. A quiet mouse click on each new season. A bell run and v35's licensed cheer on the final board. -14 LUFS.

## Files
- `config.json`, `data.json`, `build_data.py`, `fetch_season_lists.py`, `fetch_game_logs.py`, `cut_faces.py` (here). The template's tally mode is `_template-race/tally.py`; `build.py` hands over to it when data.json says `"mode": "tally"`, so award mode (v29, v30) is unchanged.
- Video, contact sheet, cover and stills: `.recordings/v44/` (the video holds the portraits and the licensed cheer, so it stays out of git).
- Render: `python3 docs/marketing/videos/_template-race/build.py docs/marketing/videos/v44-ucl-scorers-race/config.json` (`--still T ...`, `--events`). Frames are streamed into ffmpeg, so none are kept on disk.

## Post copy
- **Title:** Champions League all-time top scorers, season by season ⚽
- **Caption:** Every Champions League goal since 1992-93, top 5 after every season. Will anyone ever catch Ronaldo? Comment 👇
