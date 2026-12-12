# v53 Every Man City v Chelsea Premier League game

Harry, 12 Dec 2026 (game 59 kicks off that day, 17:30 UK): "I need a Man city vs Chelsea all results video in the meantime - let's switch it up on the animation and sounds, link the results directly to a track and make the animations smoother."

## Make it
1. `python3 docs/marketing/videos/v53-every-city-chelsea/music.py` (the track, ~3 s)
2. `python3 docs/marketing/videos/v53-every-city-chelsea/build.py` (stills: `--still 3 20 31`; full video ~4 min on 2 CPUs; `JOBS=2` by default)
3. `python3 docs/marketing/videos/v53-every-city-chelsea/measure.py` (checks every result against its beat in the finished mp4; writes `data/beat_offsets.csv`)
4. Output: `.recordings/v53-every-city-chelsea/knowitball-v53-every-city-chelsea.mp4` (not in git).

## The data (58 games, Premier League only, Aug 1992 to Apr 2026)
- City 21 wins, 10 draws, Chelsea 27 wins. Goals: City 68, Chelsea 78.
- Biggest wins (gold cards): Chelsea 6-0 City (27 Oct 2007), City 6-0 Chelsea (10 Feb 2019).
- Source 1: `_template-every-game/fetch_h2h.py` (football-data.co.uk from 1993/94, engsoccerdata before).
- Checked game by game by `verify.py` (`data/verify.csv`):
  - 54 games: two or three sources agree (engsoccerdata, football-data.co.uk, ESPN scoreboard).
  - 1992-93, both games (City 0-1 Chelsea, 20 Sep 1992; Chelsea 2-4 City, 9 Jan 1993): engsoccerdata, and Wikipedia's "1992–93 Manchester City F.C. season" results table (checked by hand).
  - ESPN disagrees on two games, both its own error: 5 Dec 2009 (ESPN 1-0, real City 2-1) and 27 Feb 2010 (ESPN 3-1 Chelsea, real Chelsea 2-4 City). engsoccerdata and football-data.co.uk agree on both.
- Not in the video: cup games, and the old First/Second Division games before 1992.

## What changed from v27/v28
- Picture: a mosaic, not a scrolling belt. 59 slots from the first frame; each result drops into its slot and stays. Card colour = winner (sky blue City, royal blue Chelsea, slate draw). Scores always City first ("SCORES SHOWN CITY – CHELSEA"). Slot 59 is "TODAY ?" and lights up gold at the end.
- Smoother: 60 fps; eased drop that accelerates into the slot, a damped squash on landing, motion blur on the drop (5 samples per frame), odometer numbers, a spring tally bar. Nothing on screen for under a second (cards stay; banner 6 s; Discord 4 s).
- Sound: one own-made track (`music.py`, numpy only, 132 bpm, A minor, Am-F-C-G house groove). No per-result drum or marimba. Each card landing adds a short "thock": bright for City, deep for Chelsea, soft for a draw; the template's stamp on the two 6-0s and the end banner, its card slap on the Discord card.
- Results on the beat: `build.py` runs librosa's beat tracker on the track, snaps each beat to the kick's attack, and lands result N on detected beat 4+N. Measured on the finished mp4: every card lands within one frame of its beat (see `data/beat_offsets.csv`).

## Caption idea
"Every Man City v Chelsea Premier League game ⚽ Chelsea lead 27-21. Game 59 is today. Your score? 👇 Discord + closed beta: link in bio."
