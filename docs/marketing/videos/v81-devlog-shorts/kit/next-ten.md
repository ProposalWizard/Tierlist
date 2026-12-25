# The next ten "Day N" shorts

Same shape as the first three: one broken thing, why it broke, the fix, one number, one question.
Every number was read in `lib/patchNotesData.ts` on 25 Dec 2026 (line given). Code lines were read, not run.

**"Test copy"** = a throwaway copy of the game with the old bug switched back on. The real game is never touched. That is how the "before" in shorts 1 and 3 was filmed (`build/film/README.md`).

## Read this first
- **Number 3 (full power over the bar) is not fixed for players yet.** The fix sits behind a testing switch that is OFF by default (`lib/star/gameplayVersion.ts:66-72`). Today a normal player still gets the old shot. Either switch it on for everyone first, or turn the short into a question: "15% of full-power shots fly over. Do I fix it?"
- **Number 5 (penalties): the "now" number has moved since.** Measure it again before saying one.
- **Every "test copy: yes" means the old rule is one small piece of code to put back.** None of the ten has been filmed yet.

| # | First words | What was broken | Why | Number | Note | Film the "before"? |
|---|---|---|---|---|---|---|
| 1 | "Top corner. Saved. Every time." | A perfect free kick into the very top corner was nearly always saved | Once the ball passed his wall the keeper reacted in 0.08 s, and his 2.7 m reach still covered the corner | **11% → 79%** go in, against a 92-rated keeper | 0.135, 1 Nov (lines 1922, 1945) | **Yes, test copy.** One word: `corner: true` to `false` in `lib/star/kindRules/freeKick.ts:88` |
| 2 | "My game gave out 70 Ballon d'Ors in 213 seasons." | Your player won it about one season in three | You could win it without a trophy. Now you need the league, the Champions League, a World Cup or the Euros | **70 → 4** in 213 simulated seasons | 0.29, 5 Oct (lines 12024, 12095) | **No film needed: a counter.** For pictures, the Ballon d'Or night with the trophy rule off (`lib/star/ballonDor.ts:326`) |
| 3 | "I hit it full power and it went over the bar. Again." | Full-power shots flew over | Shots were too strong at high power: 103 km/h, now 96 | **15.7% → 0.7%** go over | 0.53, 13 Oct (lines 8571, 8628) | **Yes, no test copy needed.** The game has both: Play Area → Oct 13 update → Old / New. See the warning above |
| 4 | "The wall ran off to chase the ball." | Hit the wall with a free kick and two or more of them legged it after the ball | The wall men moved whenever the back line moved | **160 of 344 → 1 of 171** kicks | 0.34, 7 Oct (line 10804) | **Yes, test copy.** Take out one check in `lib/star/canvasEngine.ts:5958` |
| 5 | "My keeper never moved for a penalty." | Aim at a corner and you scored. Aim down the middle and you never did | The keeper did not react to penalties at all | Corner **99.8%** scored, middle **0%** | 0.10, 24 Sep (lines 20651, 20875) | **Yes, test copy.** `commitChance` to 0 in `lib/star/penaltyKeeper.ts:232`. "Now" number: 0.10 says 70.3%, 0.16 says 75% (line 15588). Measure again |
| 6 | "A defender won the ball and shot at his own keeper." | He won the loose ball and it rolled at his own goal | The note does not say why. Find out before writing the line | **31 of 48 → 0** | 0.25, 3 Oct (lines 12723, 12892) | **Yes, test copy** (`lib/star/canvasEngine.ts:6403` and the loose-ball rule at 7552) |
| 7 | "I played him through on goal. He ran back to fetch the ball." | A runner turned round instead of meeting the pass | A man on a run ignored a ball that was ahead of him | **14% → 48%** of passes reach him | 0.39, 8 Oct (lines 9927, 9985) | **Yes, test copy.** Switch off `runMeetPoint` in `lib/star/canvasEngine.ts:5520`. 48% is still under half, so say so |
| 8 | "League Two clubs were knocking out the Premier League one time in three." | Cup shocks were normal | The score came from a simple ratio of the two teams, which made every gap look small | **34% → 8%** | 0.114, 19 Oct (line 8079; cause in `lib/star/cups.ts:541-546`) | **Partly.** Put the old sum back and film a cup round. Made-up results, so mark it ILLUSTRATION. Club names only, no badges |
| 9 | "I scored, pressed replay, and the replay could miss." | A goal replay played the chance again, with new luck | The game kept who scored and when, but not how | No before and after number. Use: **every goal is now recorded 30 times a second** | 0.35, 7 Oct (line 10498) | **Not checked.** The old replay player has to be rebuilt first. The note says it *could* end differently, so never say it always did |
| 10 | "Our corners were taken six metres from the flag." | The ball sat well inside the pitch | The corner camera could not fit the flag, the run-up and the far post in one picture | **6 to 7.5 m → about half a metre** (0.45 to 0.75) | 0.11, 25 Sep (lines 20416, 20489) | **Yes, test copy.** The spot is two numbers in `lib/star/canvasEngine.ts:2914-2915` |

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
- "Our commentator said the same line 8 times a match." 8.3 → 0.1 repeats a match, 200 simulated matches (0.19, lines 15923, 16001). Needs sound on.
- "We made a training drill almost nobody could pass." 6% → 100% pass within 3 tries (0.24, line 13125).

**From today: film 10 seconds of the bug before anyone fixes it.** Same angle, then film it again after.
