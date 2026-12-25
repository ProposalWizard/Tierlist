# The devlogs: what to copy, and the shorts to make (25 Dec 2026)

From four videos, one page each: `b2.md` (Josh, 1:47, 279k) · `b1.md` (GAFFER 2, 15:06, 127k) · `b3.md` (Geografifa, 8:11, 529k) · `b4.md` (GAFFER 1, 10:34, 93k).
Views are from our earlier list, not re-checked. MEASURED = our tool. Why people watched is always a GUESS.

## The answer
**One short = one broken thing, why it broke, the fix, one number.** Our patch notes are already written that way. What we lack is film of the "before".

## 1. The shared recipe

| | Josh | GAFFER 1 | GAFFER 2 | Geografifa |
|---|---|---|---|---|
| Face on screen | none | none | none | none |
| Cuts a minute | 3.4 | 9.6 | 6.6 | 4.0 |
| Middle shot | 14.7 s | 4.3 s | 7.0 s | 8.6 s |
| Brightness | 0.31 | 0.21 | 0.40 | 0.24 |
| First words | his name, "day 64" | "football games used to…" | 15 s silent, a goal | "football games have a bit of a problem" |
| Before v after | yes, twice drawn on | the journey | yes, tagged | "two weeks ago" |

1. **The game is moving from the first frame.** No logo first, no face at all.
2. **They speak as a fan first.** Two of four open with what is wrong with football games.
3. **Before, then after.** All four do it. GAFFER 2 tags it BEFORE / AFTER with dates.
4. **They say the insult first:** "is it AI", "is it PES", "kicks don't look human", "a bit embarrassing".
5. **One number a fan can picture:** a third of shots on target; Bolt runs 11 metres a second.
6. **They get weak at the same place:** money, menus, lists of future features.

They are all 16:9 YouTube videos with no running captions, and none is a vertical short. Josh proves the *story*, not the *edit*.

## 2. What makes a moment clip-able (30-45 s)
All five, or skip it:
- It **starts on something you can see going wrong** (or being built).
- It needs **nothing from before it**.
- **One** change.
- **One** number, or one word fans already use (scripted, ghosted, manual).
- It **ends on the picture of it working**, not on a sentence.

### The 3 best moments in each long one

| Video | Time | Length | Moment | Why it would work alone |
|---|---|---|---|---|
| GAFFER 2 | **6:53-7:29** | 36 s | BEFORE / AFTER, same match, players twitching then smooth | You see it with the sound off |
| | **9:27-10:11** | 44 s | Shots never missed, now a third on target; ball going through players, once a minute to once every ten | Embarrassing + two numbers + every FIFA player's complaint |
| | **7:52-8:27** | 35 s | "The defender has to buy it", slow motion, tag "sold him" | One rule, a skill in each clip |
| GAFFER 1 | **4:44-5:02 + 5:18-5:38** | 38 s | First matches rough, it clicked, tears; then it measured fine and played worse, so they went back | A whole story with a fall |
| | **3:07-3:43** | 36 s | A mod, then one player and one ball | Tiny start beside today's game |
| | **8:15-8:46** | 31 s | A stadium built stand by stand | Something appears; works silent |
| Geografifa | **0:36-1:16** | 40 s | Physics football, a nudge ruins the shot, then the QWOP man | One idea and one joke |
| | **3:04-3:40** | 36 s | "There's already some comments below": why kicks look weak | Answers the insult, gives the cause |
| | **6:21-7:05** | 44 s | Faces by era, up to 900 thousand combinations | Close-up faces, big number |

Josh's whole video is one short. Its core is 0:39-1:36. Cut the 16-second freezes to 3 and it is about 30 s.

## 3. Turning our patch notes into this
A "Fixed" line in a patch note already has the four parts:

| Seconds | On screen | From the patch note |
|---|---|---|
| 0-3 | The broken thing, close up. First words = the complaint | the title of the fix |
| 3-10 | Freeze 3 s. Red ring on the culprit, one arrow | "detail": what went wrong |
| 10-18 | Why, in one plain sentence | the cause |
| 18-32 | Same angle, same ring, fixed. BEFORE number → AFTER number | "was" and "now" |
| 32-38 | It plays once with no talking. Then one question, then "Follow for more." (RUL-KIB-005) | - |

**The first six (numbers read in `lib/patchNotesData.ts` today):**

| # | First words | Number | Note | Before film? |
|---|---|---|---|---|
| 1 | "A centre back won the Golden Boot in my game." | 1 wrong label; then 19 seasons checked, every winner a real attacker | 0.37 | None found. Draw it, mark ILLUSTRATION |
| 2 | "Top corner. Saved. Every time." | 11% → 79% go in | 0.135 | Not in the patch note. Film with the rule off in a test copy |
| 3 | "My own team-mates blocked a third of my long shots." | 34.4% → 0% | 0.3 | None. v01 had to draw it |
| 4 | "Hit it full power and it went over the bar." | 15.7% → 0.7% | 0.53 | Not checked |
| 5 | "My game gave out 70 Ballon d'Ors in 213 seasons." | 70 → 4 | 0.29 | Not needed: a counter |
| 6 | "We built a goalkeeper mode and forgot the grass." | none | 0.2 | None found. Draw it, mark ILLUSTRATION |

**Warning on number 3:** the 34% is **long shots only** (tight angles were 11.2%). Episode 1's line E11 and our earlier shorts list say "one in three shots". That is wrong. Say "one in three long shots".

**Facebook and YouTube: one file, two sets of words** (my reasoning; no Facebook numbers exist for these creators)
- **Same file:** 1080 x 1920, 30-40 s, captions burned in, words inside x 64-940 and y 270-1420 (FACT-KIB-019).
- **Facebook Reels (3-90 s, FACT-KIB-015):** people there do not follow the series. Open on the football complaint; "Day 154" is only a small label. End question = an argument: "Should a top corner ever be saved?"
- **YouTube Shorts:** put the day in the title: "Day 154: my keeper saved everything". Set the related video to episode 1.
- **Day count:** 25 July = day 1, so 25 December = day 154.

## 4. The 8 changes, ranked

1. **One fix per short.** Our v01 put about nine facts from three patch notes in 45 s. Josh gives one change 107 s. (v81)
2. **Save a "before" clip before anything is fixed.** 10 seconds, same angle, before the change goes in. This is the one thing we cannot make later. For keepers we can still film it: Settings has "Keepers: New | Old". (all shorts, from today)
3. **Ring, arrow, freeze, then the same ring on the fixed clip.** 3 s each. (v81, and v66 E11-E13)
4. **Episode 1: before and after inside the first 30 seconds.** GAFFER 2 made people wait until 6:53. July v today, BEFORE / AFTER tags with dates. (v66, after E03)
5. **Say "yes, it's made with AI" in the first two minutes, not near the end.** Move E16 up beside E02. Both GAFFER videos answer it by 2:10. (v66)
6. **Open with the fan's complaint, not with us.** Drop "3 mates are building the best football game ever" as the first line. (v66 E01, v81, and the hook in the `patch-note-video` skill)
7. **Cut episode 1's live match (E14-E15) to 60-90 s, about one bad thing.** The plan says 2-3 minutes. GAFFER's own career play-throughs got 1k to 8k, his devlogs 93k and 127k. (v66)
8. **End on a question about the viewer's club:** "Which club are you starting at?" Then "Follow for more." No money talk, no list of future features. (v66 E17-E19, pinned comment)

**Order to make them:** shorts 2, 1, 5 first (a keeper, a joke, a big number). The one that wins becomes episode 1's opening.

## 5. Not checked
- **The sound.** I read every word but heard nothing. Music, tone, and whether GAFFER's second voice is AI are guesses (the pitch does differ: about 135 Hz against 165 Hz).
- **Between the pictures.** In the three long videos I saw about one frame every 3 seconds.
- **Views today, comments, watch time, Facebook.** None looked at.
- **Our own old footage.** I looked only in the repo's patch-note folders, not in Drive, R2 or your phones.
- **Is each fix still in the live game?** Read from the patch notes, not played. Check before posting (RUL-KIB-004).
- **v81:** no folder existed when I looked, so these notes are for its builder, not a review of it.
