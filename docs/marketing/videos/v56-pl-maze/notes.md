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
