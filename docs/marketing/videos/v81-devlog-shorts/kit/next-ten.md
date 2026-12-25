# The next ten "Day N" shorts

Same shape as the first three: one broken thing, why it broke, the fix, one number, one question.
Every number was read in `lib/patchNotesData.ts` on 25 Dec 2026 (line given). Code lines were read, not run.

**"Old version"** = the game exactly as it was saved on that date, run again. Use this for every "before" (Harry, 25 Dec: the first ones looked "nothing like the game").
**"Test copy"** = today's game with the old bug put back by hand. It has today's graphics, so it must never carry an old date. If one is ever used, it says ILLUSTRATION on screen. The line of code is only kept here so the fault can be found.

## Read this first
- **Number 3 (full power over the bar) is not fixed for players yet.** The fix sits behind a testing switch that is OFF by default (`lib/star/gameplayVersion.ts:66-72`). Today a normal player still gets the old shot, so never say it is fixed. Either switch it on for everyone first, or turn the short into a question: "15% of full-power shots fly over. Do I fix it?"
- **Number 5 (penalties): the "now" number, measured on 25 Dec, is 77 in 100 scored overall, and 76 in 100 into a corner.** Measure it again on the day it is recorded.
- **Number 9 (the replay) is not confirmed.** Don't record it. See its row.
- **Two more things that are off for players:** Leo's newer keeper catches (0.123), and the busier match around you (0.45). Never show either as today's game. Team-mates running on before they shoot (0.53) is off as well, so number 7 is only about the pass reaching him.
- None of the ten has been filmed yet.

| # | First words | What was broken | Why | Number | Note | Film the "before"? |
|---|---|---|---|---|---|---|
| 1 | "Top corner. Saved. Every time." | A perfect free kick into the very top corner was nearly always saved | Once the ball passed his wall the keeper reacted in 0.08 s, and his 2.7 m reach still covered the corner | **11% → 79%** go in, against a 92-rated keeper | 0.135, 1 Nov (lines 1922, 1945) | **Yes, old version `df897d3f7`, 1 Nov.** The rule: `corner: true` to `false` in `lib/star/kindRules/freeKick.ts:88` |
| 2 | "My game gave out 70 Ballon d'Ors in 213 seasons." | Your player won it about one season in three | You could win it without a trophy. Now you need the league, the Champions League, a World Cup or the Euros | **70 → 4** in 213 simulated seasons | 0.29, 5 Oct (lines 12024, 12095) | **A counter, over the old results page from `ad867e776`, 5 Oct.** Not the 3D awards night, that came on 22 Oct. The rule: `lib/star/ballonDor.ts:326` |
| 3 | "I hit it full power and it went over the bar. Again." | Full-power shots fly over. **They still do for players** | Shots are too strong at high power: 103 km/h, or 96 with the test switch on | **15.7%** go over today, **0.7%** with the test switch on | 0.53, 13 Oct (lines 8571, 8628) | **Yes, and no old version needed.** Today's game does it. To show both: Play Area → Oct 13 update → Old / New. See the warning above |
| 4 | "The wall ran off to chase the ball." | Hit the wall with a free kick and two or more of them legged it after the ball | The wall men moved whenever the back line moved | **160 of 344 → 1 of 171** kicks | 0.34, 7 Oct (line 10804) | **Yes, old version `ad867e776`, 5 Oct.** Measured on it: 86 of 171 walls. The rule: `lib/star/canvasEngine.ts:5958` |
| 5 | "My keeper never moved for a penalty." | Aim at a corner and you scored. Aim down the middle and you never did | The keeper did not react to penalties at all | Corner **99.8%** scored, middle **0%** | 0.10, 24 Sep (lines 20651, 20875) | **Yes, old version `a403414fb`, 24 Sep.** Measured on it: 299 of 300 went in. Flat paper men. The rule: `commitChance` in `lib/star/penaltyKeeper.ts:232` |
| 6 | "A defender won the ball and shot at his own keeper." | He won the loose ball and it rolled at his own goal | The ball kept going the way it was already going, which was towards goal | **31 of 48 → 0** | 0.25, 3 Oct (lines 12723, 12892) | **Yes, old version `6b40fe0dc`, 2 Oct.** Measured on it: 13 of 19. Flat paper men. The rule: (`lib/star/canvasEngine.ts:6403` and the loose-ball rule at 7552) |
| 7 | "I played him through on goal. He ran back to fetch the ball." | A runner turned round instead of meeting the pass | A man on a run ignored a ball that was ahead of him | **14% → 48%** of passes reach him | 0.39, 8 Oct (lines 9927, 9985) | **Yes, old version `ad867e776`, 5 Oct.** The rule: `runMeetPoint` in `lib/star/canvasEngine.ts:5520`. 48% is still under half, so say so |
| 8 | "League Two clubs were knocking out the Premier League one time in three." | Cup shocks were normal | The score came from a simple ratio of the two teams, which made every gap look small | **34% → 8%** | 0.114, 19 Oct (line 8079; cause in `lib/star/cups.ts:541-546`) | **Yes, old version `ad867e776`, 5 Oct.** Measured on it: 35 in 100. Film a real cup round. Club names only, no badges |
| 9 | "I scored, pressed replay, and the replay could miss." | **Not confirmed.** The note says an old replay "could end differently" | The old code played the chance again, but with the same luck saved, so it was meant to end the same way | No before and after number. Use: **every goal is now recorded 30 times a second** | 0.35, 7 Oct (line 10498) | **Hold.** Only testers and admins had that old replay, not players. Nobody has seen one end differently. Drop it unless someone does (old version: just before `e82edd9f2`, 7 Oct) |
| 10 | "Our corners were taken six metres from the flag." | The ball sat well inside the pitch | The corner camera could not fit the flag, the run-up and the far post in one picture | **6 to 7.5 m → about half a metre** (0.45 to 0.75) | 0.11, 25 Sep (lines 20416, 20489) | **Yes, old version `a403414fb`, 24 Sep.** Its code puts the ball 6 to 7.5 m from the side (SEEN, line 2617). Flat paper men |

## The question each one ends on
1. Should a top corner ever be saved?
2. How many Ballon d'Ors should one player be able to win?
3. Full power: should it ever go over?
4. What is the worst wall you have ever seen?
5. Keeper stands still or picks a side?
6. Worst own goal you have seen?
7. Pass to feet or into space?
8. Biggest cup shock you remember?
9. What do you want to see again: the replay or the crowd?
10. Short corner or get it in the box?

## Order I would make them
**4, 1, 5** first. A wall running away is the funniest picture, and the other two are arguments people already have about every football game. Then 2 and 7. Hold 3 until the switch is on.

## If one falls through
- "Our commentator repeated himself eight times a match." 8.3 → 0.1 repeats a match, 200 simulated matches (0.19, lines 15923, 16001). That is eight repeats in all, not one line said eight times. Old version `b3a9f58e6`, 26 Sep: confirmed in its code. Needs sound on.
- "We made a training drill almost nobody could pass." 6% → 100% pass within 3 tries (0.24, line 13125).

**From today: film 10 seconds of the bug before anyone fixes it.** Same angle, then film it again after.
