# v51 · The last to stay wins the Premier League

Harry, 11 Dec 2026: "let's remake mikeys vid of this, I feel like we can maximise watch time more in the order of them leaving and the times, also make it more premier league looking, and clearer." Then: "it can be 40 seconds, im saying execute it quicker".

Engine: v35 (`../v35-last-to-stay-ucl/`): one fixed 32° gap, hard sides, anonymous balls first, then `--cast` moves badges only. Media, badges, trophy and the mp4 live in `.recordings/v51/` only.

## The watch-time rule (set before any seed was run)
Seeds are tried in order; the first whose anonymous run meets all of these is used. The winner is never chosen.
- Total (with the 2.8 s winner card) 30-40 s.
- First exit within 1.2 s.
- While 5 or more are left, no wait between exits over 2.5 s.
- From 6 left to 2 left, exits at least 1.4 s apart.
- With 3 left: 2.5-6 s to the next exit. The duel (2 left): 3-6 s.

Gravity, top speed and gap are v35's, unchanged. **Seed 102** was the first to pass (seeds 1-101 all broke a rule, mostly a wait over 2.5 s with 7-12 left).

Casting: the big six (Arsenal, Liverpool, Man City, Man United, Chelsea, Spurs) take the last six places in a seeded shuffle; the other 14 take the first 14 in a seeded shuffle. Caption must not say or imply it is random.

## Exit timeline: Mikey's version against v51 (seconds)
| Left | Mikey (seen at 1 frame/s) | v51 seed 102 (measured) |
|---|---|---|
| 20 → 12 | 0-4 s, then a 4 s gap (4-8 s) | 0.4, 1.0, 1.3, 1.6, 1.9, 2.4, 2.8, 3.8 (no gap over 1.3 s) |
| 12 → 7 | 8-9 s | 4.0, 5.2, 5.9, 6.8, 8.7 |
| 7 left | 7 s dead zone (10-16 s) | 9.4 (Sunderland 7th) |
| 6 → 5 | Chelsea and Man United within ~2 s (17-19 s) | 11.2 Liverpool 6th, 13.6 Chelsea 5th |
| 4 left | — | 7.3 s wait, 20.9 Man City 4th |
| 3 left | 11 s (19-30 s) | 4.1 s, 24.9 Arsenal 3rd |
| 2 left (duel) | under 1 s | 6.0 s, 30.9 Spurs 2nd |
| Winner card | 31 s | Man United 1st, card to 33.7 s |

Full order: 20 Everton 0.44, 19 Hull 0.99, 18 Ipswich 1.26, 17 Coventry 1.60, 16 Fulham 1.85, 15 Bournemouth 2.39, 14 Palace 2.75, 13 Brighton 3.76, 12 Brentford 3.98, 11 Villa 5.23, 10 Leeds 5.88, 9 Newcastle 6.82, 8 Forest 8.67, 7 Sunderland 9.35, 6 Liverpool 11.18, 5 Chelsea 13.56, 4 Man City 20.87, 3 Arsenal 24.93, 2 Spurs 30.88, 1 **Man United**. Total 33.7 s.

Known weak spot: the rule set no limit with 4 left, and this run waits 7.3 s there (13.6-20.9 s).

## Look and clarity
- Safe zone: everything that matters inside x 130-950 and y 270-1480 (tall phones crop ~100 px a side; Facebook's buttons top and bottom). Ring radius 390 (centre 540, 1000).
- PL colours: #37003C purple lit behind the ring into near-black, angular 60° bands, thin green/cyan/pink slashes in the corners. White and green titles, pink OUT, green winner pill. No PL logo or wordmark image.
- Badges 126 px on white discs with a thin purple outline (dark badges read); they never shrink; no name labels.
- Big "N LEFT"; on every exit a pink pill "OUT · CLUB · 20TH" counting down the final table; the winner is "1ST".
- No pile of out badges at the bottom: they fall off screen. Knowitball mark at y 1414-1470.
- Trophy: a Premier League trophy PNG from a Google Images search (Apify, as v35), ribbons recoloured from City blue to PL pink. `.recordings/v51/trophy.png` only.

## Sound
v35's `mix_sfx`, no music. Each of the big six's exits gets a thump and a chord that grow each time; 2nd place (end of the duel) gets the biggest, with a second hit. About -15 LUFS.

## Post copy
- **Title:** The last to stay wins the Premier League 🏆
- **Caption:** All 20 Premier League clubs, one ring. Who's the last to stay? Comment your pick BEFORE the end 👇
- **Pinned comment:** Where did your club finish? 👇

Rebuild: `python3 build.py --scan 1 300` (stops at the first pass), `python3 build.py --seed 102 --cast`, `python3 check_phase.py 102`, `python3 cover.py`.
