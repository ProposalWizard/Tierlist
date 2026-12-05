# v24 · Which club has won the most Ballon d'Ors?

Harry, 5 Dec 2026: shared four Knockout Archive reels to copy the styles in our own look; then "ours has been condensed too much, also focus on sound effects too (don't need background music but addictive sound effects as it's coming. Keep the sizing of key elements the same.)" This is their bar-chart race format ("Who has beaten the big six the most?", 395k plays), sized like theirs (6 rows, ~110 px bars, big gold year), in the Knowitball look from v23.

## Data
`data/ballondor/rankings.json` (ballondor.com only, collected Oct 2026). 69 awards, 1956 to 2025, no award in 2020.
Club = the club at the time of the award. Where the site lists two clubs, the last one is the club he was at when he won:
1973 Cruyff → Barcelona, 1995 Weah → AC Milan, 1997 Ronaldo → Inter, 2000 Figo → Real Madrid, 2002 Ronaldo → Real Madrid,
2006 Cannavaro → Real Madrid, 2023 Messi → Inter Miami. Ties are ordered by who got there first.
Check: the counts add up to 69 (one per award).

Final top 6:
| # | club | Ballon d'Ors |
|---|---|---|
| 1 | Barcelona | 12 |
| 2 | Real Madrid | 12 |
| 3 | Juventus | 8 |
| 4 | AC Milan | 8 |
| 5 | Bayern | 5 |
| 6 | Man United | 4 |

Leaders through time (the stamp sound): Blackpool 1956, Real Madrid 1958, Bayern 1980, Juventus 1993, Barcelona 2011 (Real Madrid level at 12 from 2022).

## Look
v23's striped pitch green, cream italic title (second line gold), gold year. Real club badges (RUL-KIB-011, Harry 5 Dec), from the club_logos table, each inside a cream circle with a kit-colour ring at the old disc's size and place. Three clubs have no logo row and keep the kit-colour disc with a three-letter code: Dukla Prague, Ferencvaros, Marseille. Badges are downloaded to .recordings/v24/badges/, never the repo. Bars in kit colours. Leader: gold border + crown. Under each bar: the club's last winner.

## Beats (59.0 s, 1080×1920, 30 fps)
| time | picture |
|---|---|
| 0.0–2.4 | Title, "1956 → 2025" |
| 2.4–51.4 | One year every 0.7 s; the winner's bar grows; bars swap places smoothly |
| 51.8 | Card: 70 YEARS LATER… BARCELONA 12 · REAL MADRID 12 · DEAD HEAT · WHO WINS THE NEXT ONE? COMMENT |
| 55.5–59.0 | Discord pop-up: DISCUSS THE GAME WITH US · + JOIN THE CLOSED BETA · LINK IN BIO |

## Sound (RUL-KIB-010): no music, four effects, all ElevenLabs sound generation (files in `sfx/`)
| file | prompt | used for |
|---|---|---|
| clack.mp3 | a single wooden game counter clacked down hard onto a wooden board, close mic, dry room, one hit | every award (69): a club's bar grows. Each one pitched a little higher (×1.00 → ×1.45) so it builds |
| stamp.mp3 | a heavy rubber stamp pressed hard onto paper on a wooden desk, close mic, dry, one press | a new leader: the gold border and crown move (0.3 s after that year's clack) |
| gavel.mp3 | a wooden gavel struck twice on a wooden sound block in a quiet room, close mic | the final card lands |
| card.mp3 | a playing card flicked down onto a felt table, close mic, dry, single | the Discord pop-up lands |

Listen check (Zocialgen listen.py, 5 Dec): 129 hits found; every one is within 120 ms of an event below (the extra at 51.98 s is the gavel's second strike). Loudness about -18 LUFS, peak -1.3 dB (mono effects to both sides, fixed gain + peak limit).

Events other than the 69 clacks (time, file, picture):
```
  4.10  stamp   x1.00  1958: new leader Real Madrid, gold border + crown move
 19.50  stamp   x1.00  1980: new leader BAYERN, gold border + crown move
 28.60  stamp   x1.00  1993: new leader Juventus, gold border + crown move
 41.20  stamp   x1.00  2011: new leader BARCELONA, gold border + crown move
 51.80  gavel   x1.00  final card lands
 55.50  card    x1.00  Discord pop-up lands
```
Full list: `python3 build.py --events`.

## Post copy
- **Title:** Which club has won the most Ballon d'Ors? 🏆
- **Caption:** 70 years of the Ballon d'Or, club by club. It ends level: Barcelona 12, Real Madrid 12. Who wins the next one? Discuss it in our Discord and join the closed beta: link in bio. (Source: ballondor.com; club at the time of the award.)
- **Pinned comment:** Barcelona or Real Madrid: who gets number 13 first? 👇
- **Hashtags:** #ballondor #realmadrid #barcelona #football

Rebuild: `python3 build.py` (frames in /home/user/Tierlist/.recordings/v24/frames). Stills: `python3 build.py --still 20 38`.
