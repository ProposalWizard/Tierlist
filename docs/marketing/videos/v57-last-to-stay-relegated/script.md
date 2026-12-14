# v57 · The last to stay gets RELEGATED

Harry, 14 Dec 2026: "create a last to win type video in the exact same format as before but this time about relegation
with City and united as the last two teams and united being relegated".

Same format as v51 (`../v51-last-to-stay-pl/`): same ring, physics, colours, badges, table and sound, turned round:
- Escaping the ring = SAFE. Pill on each exit: "SAFE · CLUB · 1ST" (green), the table fills from 1st down.
- The last one left is 20th: red glow, "20TH · RELEGATED!", "DID YOU GUESS IT?". No trophy, cheer or confetti; a falling bell run.
- Cast (badges only; the run is the same move for move): Man United is the last one left, Man City the last to escape
  (19th), Arsenal/Spurs/Liverpool/Chelsea 15th-18th, the other 14 clubs 1st-14th in a seeded shuffle.

## Seed
No seed in 103-400 meets every v51 watch rule with today's physics (the same as v51, whose final cut used near-miss 289).
A looser search over 1-1600 listed near-misses; seed **135** is used: 34.7 s, misses one rule (4 left waits 4.8 s, limit 4.5);
3 left 4.8 s, the City-United duel 4.3 s. Seed 289 was not used so the chase is not the same as v51's.

Order: 1 Coventry 0.4 · 2 Fulham 0.9 · 3 Leeds 1.7 · 4 Newcastle 2.3 · 5 Hull 3.0 · 6 Bournemouth 3.3 · 7 Palace 5.6 ·
8 Villa 7.2 · 9 Brighton 7.4 · 10 Everton 7.8 · 11 Ipswich 8.8 · 12 Sunderland 9.5 · 13 Brentford 10.0 · 14 Forest 11.9 ·
15 Chelsea 13.5 · 16 Liverpool 15.8 · 17 Spurs 20.6 · 18 Arsenal 24.9 · 19 Man City 31.9 · 20 **Man United** (relegated).

## Make it
Assets in `.recordings/v57/` (badges from a.espncdn.com/i/teamlogos/soccer/500/<id>.png; fonts Poppins Bold/ExtraBold
in `.recordings/fonts/`). `python3 build.py --seed 135 --cast [--still 1 33]`.

## Post copy
- Caption: All 20 Premier League clubs, one ring. Escape and you're safe… the last one left goes down 😬 Who's your pick for the drop? 👇 #PremierLeague #MUFC #ManCity #PL #Knowitball
- The caption must never say or imply the order is random (the big clubs are cast last on purpose, as in v51).
