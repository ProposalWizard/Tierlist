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

## Round 2 (Harry 11 Dec: "the circle can be a little bit bigger", "the teams who are out should go to the bottom", "just a bit more of edging")
- Ring radius 416 (was 390), moved up to y 485-1331. A badge touching the inside of the line sits at x 130/950 exactly; the line goes 13 px into the side margin. (430 would put badges outside x 130-950.)
- Out clubs fly in a 0.55 s arc into a table under the ring: 2 rows of 10 small badges (64 px), 1st-10th on top, 11th-20th below, 20th last. The winner fills the "?" in 1st on the card. No badge falls on the card.
- OUT pill sits right of "N LEFT"; the Knowitball mark moved under the title.
- Physics: v35's with a small tweak: gravity 720 (was 800), top speed 920 (was 1050), wall restitution 1.1 (was 1.0). A soft tick and a tiny flash on every wall hit; a tick when a badge lands in the table.
- Trophy: red and green reflections desaturated.
- New rule: with 4 left, no wait over 4.5 s.

**Seed:** no seed in 1-4000 met every rule with the bigger ring (checked with speed, gravity and gap tweaks too). Seed **289** is the best: it meets every rule except 3 left, which waits 6.3 s (limit 6.0). Taken on Harry's "hurry up". Winner: **Man United** (not chosen).

Exits (s): 20 Sunderland 0.53, 19 Bournemouth 1.10, 18 Everton 1.86, 17 Villa 2.21, 16 Fulham 4.21, 15 Coventry 4.50, 14 Ipswich 5.50, 13 Brentford 5.66, 12 Forest 6.49, 11 Newcastle 6.78, 10 Brighton 8.61, 9 Palace 10.45, 8 Leeds 12.20, 7 Hull 12.97, 6 Man City 15.10, 5 Liverpool 16.65, 4 Arsenal 20.70 (4.1 s with 4 left), 3 Chelsea 27.02 (6.3 s with 3 left), 2 Spurs 30.84 (3.8 s duel), 1 Man United. Total 33.6 s.

Rebuild: `python3 build.py --seed 289 --cast`.

## Round 3 (Harry 11 Dec: cover like the UCL one, the exit "a little bit weird", table down, bigger circle, bigger logo at the bottom, counter centred)
- Same run: seed 289, same physics, same exit times (only picture and sound changed).
- Cover: `cover.py` is v35's cover line for line; only PL colours, clubs and trophy changed (the UCL starball at the top has no PL equivalent, so it is left out).
- Exit: a badge flies 0.35 s outside the ring (its own physics), then the pink ring-pop, then it is pulled into its table slot in 0.5 s with a small settle ring. Sound: a noise whoosh as it leaves, the bubble pop and climbing bell on the ring-pop, a click as it lands.
- Table down 11 px (rows y 1384/1448, 60 px badges, bottom edge 1478): any lower leaves y 1480.
- Ring: kept at radius 416. A badge inside already touches x 130 and 950, so a bigger ring would push badges into the side margins.
- KNOWITBALL: moved to the very bottom, about 2x (64 px icon), icon and word centred on one line. It sits at y 1483-1547: there is no room above 1480 under the table, so it ends 67 px into the bottom zone.
- "N LEFT" centred under the title (y 380-430), the OUT pill centred under it (y 441-483).
