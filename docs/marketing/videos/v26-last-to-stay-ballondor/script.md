# v26 · The last to stay wins the Ballon d'Or

Same build as v25 (`../v25-last-to-stay/build.py --set ballondor --seed 2`), asked for by Harry on 5 Dec 2026: 20 players instead of clubs.

## Players
All 20 are from the 2025 Ballon d'Or ranking on ballondor.com, as saved in `data/ballondor/rankings.json` (2025 rows; the club is the one listed there):
Dembélé (PSG), Yamal (Barcelona), Vitinha (PSG), Salah (Liverpool), Raphinha (Barcelona), Hakimi (PSG), Mbappé (Real Madrid), Palmer (Chelsea), Pedri (Barcelona), Kane (Bayern), Kvaratskhelia (PSG), Doué (PSG), Vinícius Jr (Real Madrid), Bellingham (Real Madrid), Haaland (Man City), Rice (Arsenal), Olise (Bayern), Wirtz (Liverpool), Gyökeres (Arsenal), Lautaro (Inter).
Each player is shown as his real head only (see the later update below).

## Fair
Fixed seed, winner not chosen. Seed 1 would replay v25's exact motion, so the next seed in order was used: **seed 2** (elimination 33.9 s, inside 30–45 s). Winner: **Kane**. (Superseded 5 Dec by the heads update below: seed 4, Gyökeres.)

## Beats (first version, 40.75 s; the heads version is 39.2 s, winner Gyökeres)
0–1.6 title · 1.6–33.9 play ("N PLAYERS LEFT", "OUT: <name>") · 34.3 winner ball to the centre, "KANE · WINS THE BALLON D'OR!", "DID YOU GUESS IT?" · 37.5–40.75 Discord pop-up (closed beta, link in bio).

## Sound
Same four ElevenLabs effects as v25 (`../v25-last-to-stay/sfx/`): hoop 495, clack 354, net 19, whistle 1. No music. -17.4 LUFS.

## Post copy
- **Title:** The last to stay wins the Ballon d'Or 🏆
- **Caption:** 20 of last year's top Ballon d'Or names, one goal, real physics. Comment your pick BEFORE the end 👇 Discord + closed beta: link in bio.

## Update 5 Dec 2026 (Harry: red text blocked; real badges and faces, RUL-KIB-011)
- The "OUT: NAME" line is now its own dark pill (red text, cream outline) in the clear band under the ring, above the pile, drawn over everything. The ring, the goal and the balls can't cover it.
- v25: each ball is the real club badge, from the club_logos table (our own Supabase storage), on a white disc with a kit-colour rim. All 20 clubs have a badge.
- v26: each ball is the player's real face, from our self-hosted player-portraits/{sofifa_id}.png (sofifa_players, 2027 rows), in a kit-colour ring with the surname on a band. All 20 players have a face. Nothing is hot-linked from SoFIFA.
- The images are cached in .recordings/ and kept out of the repo. Physics, seeds, sounds and sizes are unchanged, so the winners are unchanged.

## Update 5 Dec 2026, later (Harry: "just their heads, not their name or a circle ... the faces are too small")
- Each player is now just his head: the portrait cut under the chin with a soft fade, a light shadow, no ring and no name.
- Heads are bigger: 151 px tall (was a 100 px ball with a smaller face inside). To fit them, the ring is bigger (radius 450, was 400) and sits a little lower; the goal net is shorter so it never touches "N PLAYERS LEFT".
- Bigger balls change the physics, so the fair seed rule ran again: seed 2 now takes 53.1 s, seed 3 never finishes, **seed 4** finishes at 32.3 s. New winner: **Gyökeres**. Seed 1–3 results are not used.
- v25 (club badges) is unchanged.
