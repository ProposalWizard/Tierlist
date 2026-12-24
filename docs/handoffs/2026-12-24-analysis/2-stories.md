# Brief 2: the stories, their logic, the tree and progression (24 Dec 2026)

**For:** a fresh chat on branch `Harry`. **Findings, story by story:** `2b-story-findings.md`. Mechanics jobs are in `1-mechanics.md`.
Harry is not a coder: plain English, short, quote the lines he would see. Never push to `main` unless he says "push".

## The verdict
The writing is good: a dry British voice, strong openings. The logic is not ready. **Stories stay OFF** (`lib/star/life/flag.ts`).

| Read in full, 276 stories | |
|---|---|
| At least one plain contradiction | 199 |
| Only small oddities | 53 |
| Clean | 24 |

Readers' marks out of 5, averaged (their judgement): opening 3.8 · stakes 2.4 · choices 2.6 · payoff 3.2.
Of the reports, 13 stories were checked a second time in the files: 12 were right, 1 (the swan) only partly proven. So expect a few false alarms: **confirm every item before you change it.**

## Three causes make most of the faults
1. **One ending for everybody.** The closing lines retell one path. Rest your ankle, then run it off a year later: "You ran it off twice." (`arc-the-ankle`)
2. **Added scenes that never ask what you chose.** Refuse the lad a lift: two weeks later he is in your passenger seat. (`arc-the-lift`, `the-lift-cs-seen`) 130 such scenes, none with a condition.
3. **The follow-up plays after a no.** Say you can't make Friday: "You said Friday" is hidden, but he still waits for you with his hand on the switch. (`arc-the-bulb`, bu-2)

## Jobs, in this order

### A. Make the logic true (about 199 stories)
Work in batches of about 20, one commit each. For each story:
1. Write its paths on paper: every first answer x every second answer.
2. Read each path aloud from start to end, as a player would. Fix what is false.
3. Prefer, in this order: **cut the scene** (most "Carry on" scenes decide nothing), **make it ask** (`requires`), **reword it so it is true for everyone**, and only then add a new line or ending.
4. No path may stop dead: after gating, every path still reaches an ending.
5. Play the changed paths on `/star-stories-dev`.

Do these first, because they also carry the most weight: hundred-balls, kid-in-digs, the-chairmans-secret, ten-minutes, the-watch, the-coin, number-nine, long-way-back, the-contract-year, kit-mans-job, gaffers-last-season, the-wages.

**One person, one set of facts.** Make a short people sheet and check against it. Found: the kit man's wife is dead in one story and talking in another; the canteen lady has a late husband, then a living one; the neighbour is "he" in some and "she" in others. Two stories are called "The armband", two "The shirt".

### B. The football must be real
About 40 of the 276 stories use your real results, form or position (readers' estimate). Dozens announce a goal, a miss or a score that your match never had: "You score on Saturday", "four-nil", "You score seven past her" whatever you scored.
- Never state a result the game did not produce. Ask for a real one (`lastGoals`, `lastWon`, `lastLost`, `lastRating`) or say nothing.
- Never say "pre-season", "opening day", "January" or snow without checking the date (`seasonShape.ts`).
- Write lines for winning. Not one story knows you won a league, a cup or the Ballon d'Or. Start with 10: first trophy, league title, cup final lost, relegation, promotion, Ballon d'Or won, Ballon d'Or lost, first cap, a World Cup, 100 goals.

### C. Choices that cost something
The kind answer is simply the best answer in about 165 of the 276 (readers' estimate). Outcomes give 5 times more than they take with the fans, and 3.4 times more in friendships.
- Aim for two answers a sensible person could defend, each losing something: your place, money, a friend, the gaffer.
- The models to copy: the-gaffers-word, her-job, the-walkout, the-watch, kit-row, long-read, chairmans-son.
- An ending is decided by the choice that mattered, not the last button. Lists are in the findings under "unfair or empty".
- 22 talk choices make no difference at all and 79 card scenes have only one button. Cut, or make them matter.

### D. Break the pattern
- "A season on" turns up about 240 times. Most stories are: a favour, a wait, a photo in the post. Bring half of them back inside the season, or end them in one sitting.
- The same person: a gruff older man who feels it and won't say it. The same ending line: flat statement, short twist. The same props: photos, frames, flasks, notebooks, tea towels.
- Almost no anger, fear, shame or lasting loss. Add rivals who win, a friend who does not forgive you, a mistake that stays.
- Give each main person their own way of talking. One page of rules, five sample lines each. **Show Harry that page first.**
- Merge or cut: three christening and godfather stories into one; the-last-year with the-contract-year; own-goal with ball-girl. Readers' weakest lists are in the findings.

### E. The tree and progression
- **Career shape.** You get 7 new stories a season at the start and 3 by the end. A veteran's longest quiet spell is typically 16 weeks. Only 27 stories are for veterans and 22 for last seasons. Any new writing goes here first.
- **Chains.** Four chains almost never happen (her-charity-game, his-dads-ticket, her-coaching-badge, grass-at-the-rec). Open the door wider or accept them as secrets: ask Harry.
- **The big story down the middle (the spine) does not exist yet.** The machinery is ready. **Harry writes it.** Offer him questions and a blank map, not a plot.
- **The career tree at the end** only means something once A is done: today it can show things you did not do.

## Questions for Harry
1. Cut the "Carry on" scenes that decide nothing? (Suggested: yes.)
2. How dark may it get? Suggested: loss and betrayal yes; no real tragedies.
3. Quality over count: fine to finish with about 230 strong stories, not 276?

## Checks
```bash
npm run -s test:star life story
npx tsx scripts/life/story-rules-check.mts
ARC=arc-the-lift npx tsx tests/star/lifeArcs.mts
```
The tests cannot tell you a line is untrue. Reading each path is the check.
