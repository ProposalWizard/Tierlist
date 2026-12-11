# v25 · The last to stay wins the Premier League

Harry, 5 Dec 2026: a Knockout Archive reel ("The last to stay wins the Premier League", 1.49M plays) to copy in our look. Notes: "ours has been condensed too much, also focus on sound effects too (don't need background music but addictive sound effects as it's coming. Keep the sizing of key elements the same.)"

## What it is
The 20 clubs of the 2026/27 Premier League (`PREMIER_LEAGUE_CLUBS`, lib/star/clubs.ts; names from `CLUB_SHORT_NAMES`) bounce inside a centre circle on our striped pitch. A small goal in the circle's line spins round. A club that goes through the goal is out and drops to the pile at the bottom. The last club left "wins the league".
- Each club is a ball in its home kit colours (plain, stripes or sleeves) with a 3-letter code. No badges (RUL-KIB-003).
- Sizes: the reference's, doubled to 1080×1920: title 96/80 px, counter number 110 px, circle radius 400 px, line 10 px, balls 100 px across, goal 36°.

## Fair
Real physics (240 steps a second), fixed seed. Seeds were tried in order 1, 2, 3… only for length (elimination part 30–45 s); **seed 1** was the first in range (37.3 s). The winner was not looked at when choosing. Winner: **Man City**.
Out order: Brentford, Palace, Spurs, Everton, Coventry, Leeds, Ipswich, Chelsea, Liverpool, Hull, Forest, Fulham, Sunderland, Arsenal, Villa, Bournemouth, Brighton, Man United, Newcastle.

## Beats (44.2 s)
| time | picture |
|---|---|
| 0–1.6 | Title, 20 balls still in the circle |
| 1.6–37.3 | Play; "N CLUBS LEFT" counts down, "OUT: <club>" for 1.6 s each time |
| 37.7 | Winner ball grows to the centre; "MAN CITY · WIN THE PREMIER LEAGUE!" and "DID YOU GUESS IT?" in gold |
| 40.9–44.2 | Discord pop-up: DISCUSS THE GAME WITH US · + JOIN THE CLOSED BETA · LINK IN BIO |

## Sound (RUL-KIB-010), no music
All made with ElevenLabs sound generation (`sfx/`), each tied to a physics event at its exact time:
| file | prompt | when | count |
|---|---|---|---|
| hoop.mp3 | a small rubber ball bouncing once off a thin metal hoop, single short metallic ping | a ball hits the circle line; each club has its own pitch (0.8–1.3×), louder when harder; max 2 per frame | 469 |
| clack.mp3 | two hard plastic balls knocking together once, single sharp clack | two balls hit each other hard; max 1 per frame | 346 |
| net.mp3 | a football hitting the back of a goal net, the net ripples | a club goes through the goal | 19 |
| whistle.mp3 | a referee blowing a metal whistle, one long full-time blast | the winner | 1 |
Mixed in numpy, -16 LUFS. Not yet listened to by a person.

## Post copy
- **Title:** The last to stay wins the Premier League 🏆
- **Caption:** 20 clubs, one goal, real physics. Comment your pick BEFORE the end 👇 Discuss it in our Discord and join the closed beta: link in bio.
- **Pinned comment:** Who did you pick? 👇

Rebuild: `python3 build.py` (Premier League) or `python3 build.py --set ballondor --seed 2` (v26). `--probe` prints length and winner; `--still T…` saves frames.

## Real badges and faces (Harry, 5 Dec 2026)
"can we use real badges and player faces please - facebook doesn't care". From this version on, v25 uses the real club badges and v26 the real player faces (see RUL-KIB-011).

## Update 5 Dec 2026 (Harry: red text blocked; real badges and faces, RUL-KIB-011)
- The "OUT: NAME" line is now its own dark pill (red text, cream outline) in the clear band under the ring, above the pile, drawn over everything. The ring, the goal and the balls can't cover it.
- v25: each ball is the real club badge, from the club_logos table (our own Supabase storage), on a white disc with a kit-colour rim. All 20 clubs have a badge.
- v26: each ball is the player's real face, from our self-hosted player-portraits/{sofifa_id}.png (sofifa_players, 2027 rows), in a kit-colour ring with the surname on a band. All 20 players have a face. Nothing is hot-linked from SoFIFA.
- The images are cached in .recordings/ and kept out of the repo. Physics, seeds, sounds and sizes are unchanged, so the winners are unchanged.
