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
- Faces (v2, Harry 9 Dec): REAL PHOTOS ONLY. No SoFIFA or FIFA game renders anywhere. Wikimedia Commons photos, cut with rembg (`era_faces.py`, spec `era_spec.json`), raw files in `.recordings/v44/faces/era/raw/`, cut faces in `faces/era/out/`. They stay in `.recordings`, never in git.
- One crop rule for every face: find the head from the cut-out's width profile (crown, widest row, then the neck), head height = 1.2 to 1.5 x head width, square side = head height / 0.75, head centred. The whole head sits inside the circle at about 75% of its height.
- Era photos: a player's photo changes at the start of the season of its spell, with a 0.3 s cross-fade and a small pop.
- Photo dates more than about 2 years from the season shown (no nearer real photo found in time): Romário 1998-99 (photo 2023), Litmanen and Rebrov (2009), Simone (2010, sunglasses), Jardel (undated), Kluivert (2006), Inzaghi 2002-03 (2011), Shevchenko 1998-99 (2007), Henry 2003-07 (2012), Raúl 1999-00 (2007), Del Piero 1998-2003 (2007), Stoichkov 1998-99 (undated, as a coach), Messi 2011-14 (2016 photo). No Ronaldo United or Messi PSG photo (dropped for bad crops).

Era photo table (from `era_spec.json`):

| Player | Shown from (until next photo) | Photo date | Source file |
|---|---|---|---|
| benzema | 2016-17 (next: end) | 1 Jun 2021 | Karim_Benzema_wearing_Real_Madrid_home_kit_2021-2022_(cropped).jpg |
| delpiero | 1997-98 (next: end) | 7 Oct 2007 | Alessandro_Del_Piero_Juventus.jpg |
| henry | 2003-04 (next: end) | 9 Jan 2012 | Thierry_Henry_applauding_2012.jpg |
| inzaghi | 2002-03 (next: end) | 2011 | Filippo_Inzaghi_2011.jpg |
| jardel | 1998-99 (next: end) | undated | MarioJardel.jpg |
| kluivert | 1998-99 (next: end) | 2006 | Kluivert7Sep2006_(cropped).jpg |
| lewandowski | 2019-20 (next: 2022-23) | 27 May 2019 | Robert_Lewandowski,_FC_Bayern_München_(by_Sven_Mandel,_2019-05-27)_01.jpg |
| lewandowski | 2022-23 (next: end) | 5 Aug 2024 | Robert_Lewandoski,_jugador_del_FCBarcelona..._(05-08-2024)_(cropped).jpg |
| litmanen | 1998-99 (next: end) | 6 Jun 2009 | Litmanen_jari.jpg |
| mbappe | 2026-27 (next: end) | 30 Aug 2026 | Kylian_Mbappé_against_Málaga..._August_30,_2026.png |
| messi | 2011-12 (next: 2023-24) | 2016 | Leo_Messi_2016.PNG |
| messi | 2023-24 (next: end) | 9 Jul 2025 | Lionel_Messi_NE_Revolution_Inter_Miami_7.9.25-178_(cropped_2).jpg |
| raul | 1999-00 (next: 2008-09) | 12 Jan 2007 | Raúl_González_footballer.jpg |
| raul | 2008-09 (next: 2010-11) | 20 Sep 2009 | Raúl_González_in_Real_Madrid_2009.jpg |
| raul | 2010-11 (next: end) | undated (Schalke, 2010-12) | Raul_Gonzalez_Blanco_Schalke.jpg |
| rebrov | 1998-99 (next: end) | 2 May 2009 | Serhiy_Rebrov.jpg |
| romario | 1998-99 (next: end) | 2023 | Senadores_da_57ª_Legislatura_(52689451805)_(cropped_-_3x4).jpg |
| ronaldo | 2012-13 (next: 2015-16) | 23 Apr 2013 | Cristiano_Ronaldo,_2012.JPG |
| ronaldo | 2015-16 (next: 2018-19) | 21 Jun 2017 | Cristiano_Ronaldo_2017.jpg |
| ronaldo | 2018-19 (next: 2025-26) | 22 Oct 2019 | Cristiano-ronaldo-juventus-2019_(cropped).jpg |
| ronaldo | 2025-26 (next: end) | 6 Sep 2025 | Cristiano_Ronaldo_2275_(cropped).jpg |
| shevchenko | 1998-99 (next: end) | 19 Feb 2007 | Andriy_Shevchenko,_2007-1.jpg |
| simone | 1998-99 (next: end) | 30 Sep 2010 | Marco_Simone_(5038454279)_(cropped).jpg |
| stoichkov | 1993-94 (next: end) | undated (as a coach, ~2010s) | cut/stoichkov.png (v1 cut, real photo) |
| vannistelrooy | 2002-03 (next: 2006-07) | 30 Apr 2006 | RVN_chelsea.jpg |
| vannistelrooy | 2006-07 (next: end) | 2007 | Ruud_van_Nistelrooy_(2007).JPG |

- Sound (v2): uniform tokens (same path, speed, size, landing pop); each landing is a deep hit (a 150 to 46 Hz kick plus the start of cinematic_impact pitched down), no clipping. Season switch: the old season shrinks, fades and slides up, the new one punches in with an overshoot (about 0.3 s), with a swept-noise whoosh and a soft low thump. A bubble pop and a climbing bell when someone enters; the impact, thump and bell chord when the leader changes; a bell run and v35's licensed cheer on the final board. Measured -14.2 LUFS, true peak -1.5 dBTP.

## Files
- `config.json`, `data.json`, `build_data.py`, `fetch_season_lists.py`, `fetch_game_logs.py`, `cut_faces.py` (here). The template's tally mode is `_template-race/tally.py`; `build.py` hands over to it when data.json says `"mode": "tally"`, so award mode (v29, v30) is unchanged.
- Video, contact sheet, cover and stills: `.recordings/v44/` (the video holds the portraits and the licensed cheer, so it stays out of git).
- Render: `python3 docs/marketing/videos/_template-race/build.py docs/marketing/videos/v44-ucl-scorers-race/config.json` (`--still T ...`, `--events`). Frames are streamed into ffmpeg, so none are kept on disk.

## Post copy
- **Title:** Champions League all-time top scorers, season by season ⚽
- **Caption:** Every Champions League goal since 1992-93, top 5 after every season. Will anyone ever catch Ronaldo? Comment 👇
