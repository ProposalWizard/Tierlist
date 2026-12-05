# v23 · Every Man United v Coventry game ever

Harry, 5 Dec 2026: shared four Knockout Archive reels ("few banging styles, we need to choose one for today or a couple, need to put our own aesthetic and spin on it"). This is their "Every X vs Y game ever" format (608k plays on Man Utd v Arsenal), for today's game: Man United v Coventry, Sat 5 Dec 2026, 3 pm, Old Trafford.

## Data
`data/h2h_raw.csv`, from https://www.mufcinfo.com/manupag/opponents/coventry-city (fetched 5 Dec 2026). 84 games, 1912 to 2024.
Checked: our count from the rows matches the page's own totals exactly: 43 United wins, 18 draws, 23 Coventry wins, goals 140-83.
The 2024 FA Cup semi-final (Wembley, 3-3) counts as a draw; United went through on penalties (shown on the tile).

## Look (our spin)
Knowitball banner look: striped pitch green, cream italic lettering with a dark shadow, gold for the leader (border + crown) and the special tiles. No club badges: each tile has a red or sky-blue bar for the home side (left) and away side (right).

## Beats (59.0 s, 1080×1920, 30 fps)
| time | picture |
|---|---|
| 0.0–2.2 | Title, three empty boxes (United wins / draws / Coventry wins) at 0 |
| 2.2–50.0 | 84 results land in their column, newest on top, year above; first 6 slow, then faster |
| 50.0 | Gold pill: UNITED LEAD BY 20 WINS |
| 52.8 | Card: TODAY · 3 PM · OLD TRAFFORD · GAME 85 · WHICH COLUMN GETS IT? · COMMENT YOUR SCORE |
| 55.6–59.0 | Discord pop-up: DISCUSS THE GAME WITH US · + JOIN THE CLOSED BETA · LINK IN BIO |

## Sound (RUL-KIB-010)
Music only: our own game tracks `04-dribble` into `09-last-attack` (public/star/music, CC0 recordings, original notes), faded out at the end, -16 LUFS. No sound effects.

## Post copy
- **Title:** Every Man United v Coventry game ever 👀
- **Caption:** 84 games since 1912. United 43, draws 18, Coventry 23. Game 85 is today at 3 pm. Which column gets it? Discuss it in our Discord and join the closed beta: link in bio. (Results: mufcinfo.com)
- **Pinned comment:** Score prediction for today? Closest gets a shout-out in #football-talk 👇
- **Hashtags:** #manutd #coventry #premierleague #football

Rebuild: `python3 build.py` (frames to /home/user/Tierlist/.recordings/v23/frames). Stills: `python3 build.py --still 12 30`.
