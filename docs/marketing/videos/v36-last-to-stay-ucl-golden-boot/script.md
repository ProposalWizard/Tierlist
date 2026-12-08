# v36 · The last to stay wins the UCL Golden Boot

Harry, 8 Dec 2026: "make another version of the ucl one but with players and to win the ucl golden boot".
Built from v35 (`../v35-last-to-stay-ucl/`): the same spinning ring, one fixed 32° gap, hard sides, real physics, v35's Champions League look and v35's final sound. Players in place of clubs.

## What changed from v35
- **Players, not clubs.** Each disc is the player's face in a circle: his portrait over a soft gradient in his club's colour, a thin club-colour rim and a white hairline. Discs are 120 px (v35's badges were 112 px): 30 players instead of 36, so the ring is filled about the same share.
- **Text:** "THE LAST TO STAY" / "WINS THE UCL GOLDEN BOOT" (gold) / "COMMENT YOUR PICK BEFORE THE END", then "N PLAYERS LEFT" and "OUT: NAME". Names show over the discs once 3 are left.
- **Winner card:** the name, "WINS THE GOLDEN BOOT!" in gold, a gold glow, a golden boot on a plinth inside the ring (drawn in `boot.py`, no third-party image), the winner's face in front, "DID YOU GUESS IT?", gold, white and blue confetti.
- **Sound:** v35's final mix as it is (`mix_sfx`): a soft marimba note per player on a bounce, wood ticks, a bubble pop and a climbing bell on every exit, a thump and a chord on the last two exits, a run of bells, a cheer and a confetti pop for the winner. No music. -15.6 LUFS.
- Frames now go straight into ffmpeg, none saved to disk.

## The 30 players
Every one has scored in this season's (2026/27) Champions League. Sources, both read 8 Dec 2026:
- UEFA, "Champions League top scorer: Luis Suárez moves level with Kylian Mbappé" (after matchday 5): Douvikas 6, Mbappé 6, Suárez 6, Haaland 5, Malen 5, Tresoldi 5, then Batrakov, Dembélé, Demirović, Bruno Fernandes, Guirassy, Kane, Raphinha, Fabián Ruiz on 4.
- soccernews.com, "Champions League Top Scorers & Assists 2026/27" (same top 14, plus everyone below).

| Player | Club | Goals (8 Dec) |
|---|---|---|
| Kylian Mbappé | Real Madrid | 6 |
| Tasos Douvikas | Como | 6 |
| Luis Suárez | Sporting CP | 6 |
| Erling Haaland | Man City | 5 |
| Donyell Malen | Roma | 5 |
| Nicolò Tresoldi | Club Brugge | 5 |
| Ousmane Dembélé | PSG | 4 |
| Ermedin Demirović | Stuttgart | 4 |
| Bruno Fernandes | Man United | 4 |
| Serhou Guirassy | Dortmund | 4 |
| Harry Kane | Bayern | 4 |
| Raphinha | Barcelona | 4 |
| Fabián Ruiz | PSG | 4 |
| Alexander Isak | Liverpool | 3 |
| Bradley Barcola | Liverpool | 3 |
| Anthony Gordon | Barcelona | 3 |
| Désiré Doué | PSG | 3 |
| Federico Valverde | Real Madrid | 3 |
| Lamine Yamal | Barcelona | 3 |
| Lautaro Martínez | Inter | 3 |
| Matheus Cunha | Man United | 3 |
| Nico Paz | Como | 3 |
| Phil Foden | Man City | 3 |
| Scott McTominay | Napoli | 3 |
| Jude Bellingham | Real Madrid | 2 |
| Julián Álvarez | Atlético Madrid | 2 |
| Viktor Gyökeres | Arsenal | 2 |
| Florian Wirtz | Liverpool | 2 |
| Michael Olise | Bayern | 2 |
| Eberechi Eze | Arsenal | 2 |

Left out, on purpose:
- **Salah:** not in this season's Champions League (he is at Trabzonspor; UEFA's player page lists Europa League and Conference League games only).
- **Vinícius Jr and Osimhen:** in the competition but not on the scorer list on 8 Dec, so not contenders.
- **Batrakov (Galatasaray, 4):** we have no portrait of him.

## Faces and images
- Faces: our self-hosted player portraits (Supabase `tierlist-images/player-portraits/<sofifa id>.png`, found through the live site's player search, 120 px). These are SoFIFA (EA) photos, not a free licence, so they are cached in `.recordings/v36/faces/` only. Yamal uses the newer FC 27 photo v26 already had.
- Golden boot: drawn by `boot.py` into `.recordings/v36/golden_boot.png`.
- The mp4 and the cover hold the portraits and v35's licensed cheer, so both live in `.recordings/v36/` only.

## Fair
Real physics, seed chosen only for length. The 32° gap and the 30-38 s elimination range were kept from v35 and set before any run; seeds were then run in order: seed 1 58.7 s, seed 2 38.6 s, **seed 3 33.9 s** (first in range).
**Big six cast** (`--cast`, as v35): every disc is the same size and weight, so the run is the same; only the faces are moved so Mbappé, Haaland, Kane, Raphinha, Lamine Yamal and Dembélé take the last six places. Their order among themselves is a seeded shuffle, not picked by hand.
**Finish:** 1 Mbappé, 2 Kane, 3 Raphinha, 4 Dembélé, 5 Lamine Yamal, 6 Haaland. 36.7 s long (33.9 s of play, then the 2.8 s winner card).
Out order: Valverde, Tresoldi, Guirassy, Barcola, Nico Paz, Demirović, Julián Álvarez, Bruno Fernandes, Gyökeres, Cunha, Isak, Fabián Ruiz, Douvikas, Gordon, Lautaro, Malen, Luis Suárez, McTominay, Foden, Wirtz, Doué, Eze, Olise, Bellingham, Haaland, Lamine Yamal, Dembélé, Raphinha, Kane.
Checked: `python3 check_phase.py 3` = 0 frames where a disc overlaps the ring's line.

## Post copy
Do not say or imply the result is random (v35's rule).
- **Title:** The last to stay wins the UCL Golden Boot 👟
- **Caption:** 30 of this season's Champions League scorers, one ring. Who's the last to stay? Comment your pick BEFORE the end 👇
- **Pinned comment:** Who did you pick? Who's actually winning the Golden Boot this season? 👇

## Rebuild
```
python3 boot.py                         # the golden boot (once)
python3 build.py --scan 1 12            # length and winner per seed
python3 build.py --seed 3 --cast        # .recordings/v36/knowitball-v36-last-to-stay-ucl-golden-boot.mp4
python3 build.py --seed 3 --cast --still 12 34.6   # single frames
python3 cover.py                        # .recordings/v36/cover.jpg
```
Faces must be in `.recordings/v36/faces/<sofifa id>.png` first (ids are in `build.py`).

## v2, 8 Dec 2026 (Harry: "bit hard to tell who's who let's make the players faces full with an outline")
- **Full heads, no circle.** Each player is now his whole head cut-out (face, hair, chin and neck; the shoulders cut off as in v26), with a thick white sticker outline and a thin club-colour line round it. The 120 px portrait is the sharpest source we have; it is upscaled in two LANCZOS steps and lightly sharpened.
- **Bigger:** the collision circle is now 136 px (radius 68, was 60), the most that still fits 30 on the starting grid. Each head is drawn 1.3x that tall (177 px), because heads are taller than wide.
- **The ring is drawn over the heads in play,** so a head pressed on the line sits behind it, never across it. Heads that are out are still drawn over the ring as they fall.
- Names over the heads once 3 are left (a little bigger, 26 px). The winner card uses the same full head (it grows to 1.95x).
- **Fair:** the rule was kept (32° gap, 30-38 s of play) and seeds were run again in order with the bigger size: seed 1 57.3 s, seed 2 46.7 s, **seed 3 36.3 s** (first in range). Big six cast as before.
- **Finish:** 1 Mbappé, 2 Kane, 3 Raphinha, 4 Dembélé, 5 Lamine Yamal, 6 Haaland. **39.1 s long** (36.3 s of play + the 2.8 s card). -15.8 LUFS.
- Out order: Bruno Fernandes, Demirović, Cunha, Olise, Isak, Wirtz, Eze, Luis Suárez, Valverde, Tresoldi, Lautaro, Fabián Ruiz, Malen, Doué, Foden, Barcola, Douvikas, Gordon, Guirassy, Bellingham, Julián Álvarez, Nico Paz, Gyökeres, McTominay, Haaland, Lamine Yamal, Dembélé, Raphinha, Kane.
- Files (not in git): `.recordings/v36/knowitball-v36-last-to-stay-ucl-golden-boot-v2.mp4`, `cover-v2.jpg`, `contact-v2.jpg`. v1 is kept (`...-golden-boot.mp4`, `cover-v1.jpg`).
- Rebuild v2: `python3 build.py --seed 3 --cast` (writes `-v2.mp4`; `OUTSFX=` sets another suffix). v1 used the face-in-a-circle disc at radius 60; it is in git history (commit 29715c157).
