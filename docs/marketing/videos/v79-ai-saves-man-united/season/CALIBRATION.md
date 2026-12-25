# How the season was set, before any plan existed

**The one number that matters:** with nobody in charge, United go down in **41.2%** of 20,000 seasons. Opta said **41.3%** on 20 December 2026.

Run it again: `node calibrate.mjs 20000` (about 5 minutes). It only uses seasons from 9,000,001 up. The seasons that count are 1 to 10,000.

## What we did
1. **Real table, real games.** The table after 16 games and the 220 games still to play come from the official Fantasy Premier League feed. All 380 games are there, home and away once each. The table we rebuilt from the 160 results matches the real one for all 20 clubs.
2. **The score model** is the one in our own game (`lib/star/season.ts`), played minute by minute.
3. **Every club starts halfway** between its FC 27 squad rating (the eleven men who have started most) and what it has really done in 16 games.
4. **Then each club is moved up or down** until its average final points match Opta's published forecast. Newcastle, Hull and Everton were not printed anywhere we could read, so they were not moved.
5. **United alone are set on the relegation chance**, 41.3%.
6. **What one rating point is worth** was measured on ten real seasons, 2016-17 to 2025-26: 0.189 goals of goal difference a game for one point of squad rating. Our game's plain model says 0.130, so a better or worse United eleven counts 1.45 times.

## The check: five numbers we never fitted
| Club | Ours, going down | Opta, 20 Dec |
|---|---|---|
| Coventry | 38.8% | 39.3% |
| Fulham | 35.6% | 36.6% |
| Sunderland | 44.2% | 43.8% |
| Crystal Palace | 58.7% | 57.3% |
| Ipswich | 68.3% | 65.5% |

## Does the final table look real?
| | Ours, average | Ten real seasons |
|---|---|---|
| Champions | 81 points | 84 to 100 |
| 17th | 38 | 35 to 41 |
| 18th | 36 | 25 to 39 |
| Bottom | 30 | 12 to 31 |
| Goals a game | 2.88 | 2.68 to 3.28 |

Our champions are a little low. Opta's own number for Arsenal is about 80.

## What a plan can do (test plans on development seasons only)
Nobody: about 59 in 100. The best plan a computer search could find: about 76. A plan that attacks all-out in every game: about 45. So a plan matters, and it can hurt.

## What we picked ourselves
- **When injured men are back.** Carlos Baleba's date (1 February) is the official one. For Lisandro Martínez, Matthijs de Ligt, Leny Yoro, Benjamin Šeško and Manuel Ugarte no club date was public on 25 December, so those dates are ours.
- **Transfer values.** Our game's own formula from rating and age. They are not real prices.
- **The 16 men on the list.** Real players at their real clubs on 25 December 2026 (ESPN squad lists). No club has said any of them is for sale.
- **How much attack levels, press, tiredness and injuries do.** Our numbers, all printed in the rules.

## What it leaves out
United's FA Cup and Champions League games. The other clubs' January signings and injuries. Morale, weather, referees. Two regulars at other clubs had no FC 27 rating (one at Coventry, one at Hull) and were left out of their club's average.

## Sources
- [Opta Analyst, 20 December](https://theanalyst.com/articles/manchester-united-bottom-premier-league-table-christmas-arsenal-defeat): United go down in 41.3% of its simulations
- [Sports Illustrated, 20 December](https://www.si.com/soccer/supercomputer-predicts-man-utd-final-premier-league-standings-loss-at-arsenal): Opta's bottom six
- [Sports Illustrated, 6 December](https://www.si.com/soccer/supercomputer-predicts-premier-league-table-arsenal-man-city-stumbles): Opta's numbers for the rest, after 14 games
- Squads, results and dates: the official Fantasy Premier League feed, 25 December · ten past seasons: openfootball · ratings: FC 27 (SoFIFA)

## One change after the freeze (25 December 2026, 05:35 UTC)
**Our mistake, not Claude's.** The program refused Claude's plan because its buy list had five names, with two of them for the same place. The page both AIs got never forbids that. It says "Up to 3 signings" and "we go down your buy list in your order", and if there is no deal, "we go to the next name". So we made the program follow the page.

- The buy list can now be any length. We go down it and stop once 3 players have signed.
- Two names can have the same place. If both sign, the later one plays there and the man he replaces is first backup there. That is what the page says.
- Five other limits were not on the page either, so they went too: the same man twice on the buy list (he can only sign once), a £300 million ceiling on a bid, a forecast that had to be between 11 and 77 points, the same man twice on the sell list, and a backup who had to be on the buy list. A capital letter in "High" and a single name without brackets are now read as well.

**When:** Claude's answer was in. ChatGPT's was not. Neither plan had been played.

**What did not change:** no rule, no number, not a word of the message, and not the season we show. The nobody save gives exactly the same results as before, on seasons 1 to 5 and on 3,000 development seasons. Both test plans do too. All 63 checks pass.

The old and new fingerprints of every changed file are in frozen.txt. A fingerprint is a code that changes if a single letter in the file changes.
