# v56 Maze: clubs vs 1 monster (13 Dec 2026)

Harry: remake of https://www.facebook.com/reel/1153029807476699 (Overflow Lab, "194 Countries vs 1 Monster, Who Will
Survive the Maze?", 1.2M plays, 80 s) for football; then "Maybe a top 5 league clubs best club thing".

## What the original does (full video read via Apify apify/facebook-reels-scraper, ~$0.005; file in .recordings/ref-maze/)
- 0-2 s: "3, 2, 1" over a full maze, "Pick your country!" under the title (viewers pick a side first).
- A ball out roughly every 0.3-0.5 s at the start (194 -> 107 by 27 s), never a quiet moment; "<Country> is OUT!" banner.
- Names under the balls once only a few are left; a WINNER screen with confetti, "Last country standing",
  "Did your country win? Comment!", held ~5 s. Music ~92 bpm, a pop on every catch.

## Ours (all our own drawing; only the format is copied)
- `build_top5.py` (the one to post): 96 clubs from the top 5 leagues (ESPN club lists, `clubs_top5.json`), green neon
  maze on dark purple, our "VAR monster", countdown + "Pick your club!", "<Club> is OUT!", names under the last 5, confetti
  WINNER screen. Seed 4: 77.9 s chase (+4.5 s winner), longest lull 4.8 s, final two Man City v Elche, Elche win.
- `build.py`: the first, 20 Premier League clubs version (seed 39, 49.7 s, Coventry... see its stills).
- `--search` tries seeds and keeps runs of the right length with no long lull; music = our v53 track from the drop.

## v2 (Harry: "No one cares about Elche ... final 10 have at least 4 HUGE clubs")
`--ending "Real Madrid,Arsenal,Barcelona,Man Utd,Hull,Bayern,Liverpool,Lens,PSG,Como"` (winner first) puts those badges
on the balls that last longest. The chase is the same seed-4 run move for move; only the badges move. Real Madrid win.

## v3 (Harry: "the monster in the original is much faster, meaner, more interesting and more animated")
New monster (our own drawing): round crimson body, gold horns, VAR on the forehead, angry brows, eyes that look where it
moves, a saw-tooth mouth chomping 5.5 times a second. It bobs, squashes, tilts, leaves a red trail, lunges on each bite
(sparks fly, the screen shakes a little). About twice as fast: 24 clubs out by 10 s (was 10). Seed 98, 53 s in all.
The other clubs go out in a shuffled order (v2 had them leaving A to Z by league, a giveaway).

## Final (Harry: "add a comment who wins now at some point ... the music could be more satisfying")
- "COMMENT WHO WINS NOW!" yellow pill pops in over the top of the maze the moment 10 clubs are left (35 s), 3.4 s.
- Sound: the v53 groove stays as the bed (quieter, drops away in the final chase). Every catch plays a marimba note
  from the chord that is sounding (Am F C G), climbing while the monster is on a run; a bubble pop and a low thump on
  each bite; last 10 add glockenspiel + a low piano note; a riser into the final catch; the win is a C major piano chord
  with a glock run. Samples: VSCO 2 CE (CC0) marimba, glock, upright piano (`git checkout HEAD -- Percussion/Marimba
  Percussion/Glock` in .recordings/vsco/vsco). Measured: each catch lifts the 400-2500 Hz band x3.2 (median; was x1.2).
- Countdown is 2, 1 (one second each), as the original shows it (checked frame by frame: it opens on 2).
- Monster's eyebrows fixed (they slanted the sad way: now high outside, low in the middle). Cover: cover.py (96 CLUBS vs 1 MONSTER, monster huge, 8 big badges, WHICH CLUB SURVIVES?, logo).
- Rebuild the posted cut: `python3 docs/marketing/videos/v56-pl-maze/build_top5.py --seed 98 --ending "Real Madrid,Arsenal,Barcelona,Man Utd,Hull,Bayern,Liverpool,Lens,PSG,Como"` then `python3 docs/marketing/videos/v56-pl-maze/cover.py` (needs `--still 2.05` first). Riser removed (RUL-KIB-010).
