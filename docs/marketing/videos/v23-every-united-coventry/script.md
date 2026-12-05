# v23 · Every Man United v Coventry game ever

Harry, 5 Dec 2026: shared four Knockout Archive reels ("few banging styles, we need to choose one for today or a couple, need to put our own aesthetic and spin on it"). This is their "Every X vs Y game ever" format (608k plays on Man Utd v Arsenal), for today's game: Man United v Coventry, Sat 5 Dec 2026, 3 pm, Old Trafford.

## Data
`data/h2h_raw.csv`, from https://www.mufcinfo.com/manupag/opponents/coventry-city (fetched 5 Dec 2026). 84 games, 1912 to 2024.
Checked: our count from the rows matches the page's own totals exactly: 43 United wins, 18 draws, 23 Coventry wins, goals 140-83.
The 2024 FA Cup semi-final (Wembley, 3-3) counts as a draw; United went through on penalties (shown on the tile).

## Look (our spin), v2 (Harry, 5 Dec: "ours has been condensed too much ... keep the sizing of key elements the same")
Sizes taken from the reference frame, doubled to 1080×1920: three boxes 340×330 across the full width (y 268), tiles 340×110, one row per game 122 px apart, the list scrolling up with the newest result landing at y 1690.
Knowitball banner look: striped pitch green, cream + gold italic title, gold border, number and crown for the leader. Real club badges (RUL-KIB-011, Harry 5 Dec "yes"), each in a cream disc with a kit-colour ring (MUN red, COV sky blue); home side on the left of each tile. Badges come from our club_logos store, cached in .recordings/v23/badges (not in the repo).

## Beats (59.0 s, 1080×1920, 30 fps)
| time | picture |
|---|---|
| 0.0–1.6 | Title, three boxes at 0 |
| 1.6–48.6 | 84 results land in their column, one row each, list scrolls up; first 5 slow, then faster |
| 48.6 | Gold pill: MAN UTD LEAD BY 20 WINS |
| 51.4 | Card: TODAY · 3 PM · OLD TRAFFORD · GAME 85 · WHICH COLUMN GETS IT? · COMMENT YOUR SCORE |
| 54.2–59.0 | Discord pop-up: DISCUSS THE GAME WITH US · + JOIN THE CLOSED BETA · LINK IN BIO |

## Sound (RUL-KIB-010), v2: no music
Made with ElevenLabs sound generation, files in `sfx/`:
- Each result tile landing (82 of them): `tile2` "a single domino placed down hard onto a wooden table". Pitch by column (United 0.86, draws 1.0, Coventry 1.16) and rising 18% from first to last game, so it builds.
- The two gold tiles (1992 5–0, 2024 3–3), the lead pill (48.6), the GAME 85 card (51.4): `stamp` "a heavy rubber stamp pressed hard onto paper".
- The Discord card (54.2): `card` "a thick playing card slapped down onto a wooden table".
Every sound starts on the frame its tile or card lands (same clock as the picture). Mix: peak -3.7 dBFS, -27 LUFS (short clicks only, so the average reads low).

## Post copy
- **Title:** Every Man United v Coventry game ever 👀
- **Caption:** 84 games since 1912. United 43, draws 18, Coventry 23. Game 85 is today at 3 pm. Which column gets it? Discuss it in our Discord and join the closed beta: link in bio. (Results: mufcinfo.com)
- **Pinned comment:** Score prediction for today? Closest gets a shout-out in #football-talk 👇
- **Hashtags:** #manutd #coventry #premierleague #football

Rebuild: `python3 build.py` (frames to /home/user/Tierlist/.recordings/v23/frames). Stills: `python3 build.py --still 12 30`.
