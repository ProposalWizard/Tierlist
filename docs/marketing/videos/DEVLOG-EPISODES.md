> **FRAMING REPLACED 25 Dec 2026 (RUL-KIB-022).** Do not film or post from this. Facts and builds still hold; the plan is `docs/marketing/videos/DEVLOG-SERIES.md`.

# Full devlog episodes: the plan (25 Dec 2026)

Six full videos (6 to 9 minutes, 16:9), each built on 3 or 4 patch notes that tell one story. This is the plan only. Nothing here has been filmed.

**What the labels mean**
- **SEEN**: the old code, the patch note or the picture was opened.
- **MEASURED**: that version's own code was run and counted, on 25 Dec 2026.
- **GUESS**: not checked yet.
- **LIVE THEN**: the date the fault, and later the fix, joined the main version of the game (SEEN on GitHub). The public site updates from there.
- `(L12345)` is the line in `lib/patchNotesData.ts` on 25 Dec. The file moves, so search for the words if the line has moved.

**Four rules that shaped the plan**
1. **An old date only goes on the real old version.** Every BEFORE below names a saved version where both the fault and the look are right. No beat in these six episodes needs a bug put back by hand, so none needs ILLUSTRATION.
2. **Harry was not there at the start.** The first change from Harry's own account is 18 September. Anything older is "we", or Mikey tells it.
3. **Some faults never reached players.** They are marked. Say "in the version we were testing" out loud and on screen.
4. **The old look has real player photos for faces** until 25 October. Small in a long video is probably fine (GUESS, Harry decides). Never in a thumbnail or a short: use a frame with no face in it.

**What the game looked like, by date (SEEN)**

| Date | The look |
|---|---|
| 24 July | Coloured dots. The keeper is a yellow circle |
| 24 Sep to 2 Oct | Flat paper cut-out men with a white outline, plain bright green pitch |
| 3 Oct (`a319cb7ae`) | Drawn 3D players and keepers, chequered pitch |
| 6 Oct (`40d44f945`) | Every player gets his own kick, dive and catch |
| 25 Oct (`d8c4fac5f`) | Photo faces off, drawn heads for everyone |

---

## A. The ranking

| # | Title | Why it is here |
|---|---|---|
| 1 | **Our Game Had The Worst Goalkeeper In Football** | Funniest with the sound off. All five old versions can be filmed, one already is, and he grows up as you watch |
| 2 | **I Rigged The First Penalty Shootout In My Game** | A true confession with a twist: it is still rigged today. Harry asked for it himself, so "I" is honest |
| 3 | **Accrington Stanley Won The Champions League** | The best title, and the best use of Mikey. Lower because much of it is tables, and it has to really happen on camera |
| 4 | **Should A Perfect Free Kick Ever Be Saved?** | A real argument, one simple picture, three old versions side by side. Easiest to make |
| 5 | **This Defender Keeps Shooting At His Own Goal** | Four good laughs, but the thread is looser and one fault was only ever in a test |
| 6 | **20 Seasons Later, Nobody Had Got Any Older** | A lovely idea, but mostly screens and lists, and the end never reached players |

Note: `DEVLOGS.md` says Episode 2 starts from the worst thing Harry finds in Episode 1's live match. If that is the keeper, penalties or free kicks, episode 1, 2 or 4 here already fits. If not, use what he found and move these down one.

---

## B. The episodes

### 1. Our Game Had The Worst Goalkeeper In Football

**Thumbnail:** THEN and NOW. Left, the real July keeper, a yellow oval. Right, today's keeper at full stretch. Same goal, same height. No words except JULY and NOW. Episode 1's thumbnail is also the July keeper, so if that one is used, swap the left side for the 7 October keeper with his head in the grass.

**First 30 seconds:** July oval dives, cut to today's dive, cut to the head in the grass. Then: "Every time we fixed him, he found a new way to be bad."

**The thread:** one keeper, five months, and he looks different every time you see him.

**Mikey tells the start.** The July version is his time. He says what they were trying to make and why it was a yellow circle. About 40 seconds, over footage we already have (`de8efac17`, 24 July, filmed). Episode 1 shows this goal too, so film a second one.

**Beat 1: he never moved.** Note 0.10
- You see: a penalty into the corner. He stands there and watches.
- Why: nothing in the game ever told him to dive for a penalty.
- Changed: he now picks a side and goes.
- Number: 998 out of 1,000 corner penalties went in. *"a corner penalty scored 99.8% of the time; down the middle scored 0%"* (L21116)
- BEFORE: `a403414fb`, 24 Sep 10:41. `lib/star/canvasEngine.ts`, `buildPenalty`, line 2527. SEEN. MEASURED: 299 of 300 went in, and on the 31 August version he moved 0.00 metres. Look: paper men.
- LIVE THEN: until 24 Sep. On 7 August he did dive, so say "by the end of August he'd stopped moving", never "he never could".

**Beat 2: he dived, then dived back.** Note 0.16
- You see: he goes left, the ball goes down the middle, he turns round in mid-air and comes back for it.
- Why: the game kept telling him where the ball was after he had already jumped.
- Changed: one dive, and he lives with it.
- Number: he turned round on 174 of 200 kicks down the middle. Now 0. MEASURED. The note says *"the keeper dived and then dived back"* (L15924) with no count, so the number on screen is ours, from that version's own code.
- BEFORE: `9258090f8`, 27 Sep 04:01. `lib/star/canvasEngine.ts` line 6327. SEEN. Look: paper men.
- LIVE THEN: 24 to 27 Sep.

**Beat 3: he caught it and left it behind.** Note 0.32
- You see: he catches it, slides away, and the ball stays hanging where he was.
- Why: the ball was stuck to the spot, and not to his hands.
- Number: 168 of 234 catches, now 1. *"Over 234 catches the gap fell from a median 0.87 m (168 over half a metre) to a median 0.03 m (1 over half a metre)"* (L11569). MEASURED again: 191 of 233, now 1.
- BEFORE: `ad867e776`, 5 Oct 05:47. The line that keeps him with the ball is missing from `lib/star/canvasEngine.ts`. SEEN. Best chance to film: a free kick he catches. Look: drawn 3D players.
- LIVE THEN: until 6 Oct.

**Beat 4: he dived and landed on his head.** Note 0.35
- You see: a goal replay from behind the net. The keeper is upside down. The ball is already in the net, so never say he saved it. SEEN.
- Why: he was drawn for a camera that looks down from the stand. From behind the goal, a dive became a headstand.
- Changed: he can only tip so far, always towards the ball.
- Number: 2,701 ways he can dive, all checked. *"Tested over 2,701 ways he can face and dive"* (L10830)
- BEFORE: `52ca9cac7`, 7 Oct 21:55, page `/star-goal-clips-dev`, the fan's camera. `lib/star/goalClip/render.ts` has no limit on the tilt. SEEN. Real pictures already in the repo: `patch-notes/pages/0.35/img/dive-before.jpg` and `dive-after.jpg`.
- **NEVER REACHED PLAYERS.** Broken and fixed inside one update. Say "in the version we were testing".

**How to film:** all four are run and filmed. AFTER shots are today's game, same kind of chance, same corner.

**Is it live today?** Yes, all four. No switch for beats 2 to 4 (`canvasEngine.ts` lines 7612 and 7987, `goalClip/render.ts` line 187). Beat 1 follows the "Keepers" setting, which is New by default. SEEN. **Leo's newer keeper catches (0.123) ARE OFF for players** (`lib/star/leoUpdate.ts`, "keeperCatch"). Do not show them as today's game.

**Harry (about 40 minutes):** 10 to camera, 10 reading, 20 on a challenge. Harry and Mikey take ten penalties each against today's keeper. Loser posts his worst miss.

**The question:** Which real keeper is the closest to ours?

**Shorts:** 10 (left the ball behind) and 12 (head in the ground) from `next-ten.md`. New: "My keeper dived twice for one penalty".

**Weakness:** three of the four beats are "he dived wrong". If the look did not change each time it would feel like one joke told four times. Cut beat 2 first.

---

### 2. I Rigged The First Penalty Shootout In My Game

**Thumbnail:** two real frames of the 1 October shootout, two different kicks on the same side, the ball going wide at the same spot. Red ring on both.

**First 30 seconds:** three opponents miss by exactly the same distance, one after the other (left or right is random, so use a take where the sides match). Then today's shootout. Then Harry: "This one's rigged. I asked for it to be rigged. I'll show you why, and I'll show you the bit that's still rigged now."

**The thread:** can you trust the shootout? The last beat answers it, and the answer is no.

**Beat 1: a shootout was a text box.** Note 0.16
- You see: a black card, ticks and crosses, "Watching them step up...". No pitch, no ball.
- Why: only your own kick was real. Everybody else was a dice roll.
- Changed: *"Every kick on the real pitch."* (L16031)
- Number: 0 of their kicks were ever taken. That is from the code, not a count.
- BEFORE: `9258090f8`, 27 Sep. `components/star/ShootoutOverlay.tsx` line 110 (the dice) and line 147 (the words). SEEN.
- LIVE THEN: 18 to 27 Sep. Before 18 September the whole shootout was one coin flip (SEEN in a code comment). Mikey tells that line.

**Beat 2: we fixed the keeper too well.** Note 1.0 (its v0.14 part)
- You see: penalty after penalty saved, even the ones down the middle.
- Why: we taught a keeper who never moved to read nearly everything.
- Number: only 44 in 100 went in. *"only 44% went in and the keeper saved 53%"* (L17664). Today 77 in 100. MEASURED.
- BEFORE: `6208a96c3`, 26 Sep 19:17. `lib/star/penaltyKeeper.ts` lines 52 and 53. SEEN. MEASURED on it: kicks down the middle, 7 in 100 scored.
- LIVE THEN: 24 to 26 Sep.

**Beat 3: I rigged it.** Notes 0.23 and 0.24
- You see: your trial shootout. The other team only score when you are ahead. When they miss, it goes the same distance past the post every time.
- Why: Harry asked that you always take the winning penalty. The game had one plan for a miss, and used it for everyone.
- Changed: three kinds of miss, and a different run-up for each man.
- Number: *"0 of 600 rigged misses went in, 599 of 600 rigged goals did"* (L14480). Then the complaint, in Harry's words: *"the opponents miss in the same exact way and everyone does a Bruno run-up"* (L13557)
- BEFORE: `feb8041b3`, 1 Oct 15:34. `lib/star/trialShootoutRig.ts` line 76 (the rig) and line 112 (every miss 5.2 metres from the middle). SEEN, and that version's own check passes. Start a new career and play the trial. Look: paper men.
- LIVE THEN: 1 to 2 Oct.

**Beat 4: it is still rigged.** Note 0.29
- You see: today's trial. It is 2-2, and it is your kick, every single time.
- Number: 2-2 every time. *"The trial shootout is always 2-2 before your kick"* (L12371)
- Today: `lib/star/trialShootoutRig.ts` line 134. SEEN. If you miss, it stays level and the scout still comes for you.
- Say clearly: only the trial is rigged. Shootouts in real matches are not. Check that line again before recording.

**A ten-second extra:** for three hours a shootout told you that you had *"Won 2–4"* (L15970). NEVER REACHED PLAYERS, so "in the version we were testing". Version `37adddcbf` has the text box, so it needs its own copy (any time from 17:32 to 20:31 on 27 Sep). Skip it if that is a pain.

**How to film:** run and film, all of them.

**Is it live today?** Yes. Beat 2 follows the "Keepers" setting, New by default. SEEN.

**Harry (about 35 minutes):** 10 to camera (the confession wants his face), 10 reading, 15 on a real shootout against Mikey, who picks his takers out loud.

**The question:** Who would you never let take a penalty for your club?

**Shorts:** none in `next-ten.md` are on penalties. New: "I rigged this penalty shootout", and "Every one of them missed in the same place".

**Weakness:** "rigged" could make people think the whole game cheats. Harry has to say in the first minute that it is only the first shootout, and mean it.

---

### 3. Accrington Stanley Won The Champions League

**The title must be true.** The club in it is whichever small club really wins it on camera. If it is Gillingham, the title says Gillingham.

**Thumbnail:** the old season screen with a League Two club's name under Champions League, red ring round it, next to today's. Names only, no badges, so crop them out.

**First 30 seconds:** the old "who won" screen, freeze on the name, ring. Then today's table with a proper winner. Then: "The football you play was fine. Everything around it was made up."

**The thread:** each beat is a bigger competition that turns out to be fake. Your own match, then the league, then Europe, then the cup.

**Mikey carries this one.** He built the season where every league is played (note 0.114 is his), and the first fault dates from August, his time. Harry plays the fan who found it, Mikey explains.

**Beat 1: every club was a 60.** Notes 0.15 and 0.16
- You see: the best club in the league losing to anyone.
- Why: the match was told your club was a 60 out of 100, whoever you played for.
- Number: *"Whatever club you're at you win about 4 in 10, top or bottom of the table."* (L16347). Do not quote "71 to 78% now": the note itself says *"planned figure, not re-measured after the build"* (L15992).
- BEFORE: `9258090f8`, 27 Sep 04:01. `components/star/CanvasMatch.tsx` line 1027. SEEN.
- LIVE THEN: 7 Aug to 27 Sep.

**Beat 2: 19th place got promoted.** Note 0.29
- You see: a club finish 19th, then the next screen says they are going up.
- Why: last year's play-off winner was never cleared, so they went up again every year.
- Number: *"15th in League Two and 19th in the Championship were seen in a 14-season simulation"* (L12422)
- BEFORE: `ad867e776`, 5 Oct 05:47. `lib/star/promotion.ts` line 665 reads the old result. SEEN. Screen: "the divisions have changed" page. Today's game skips that page, so the AFTER is the league table.
- LIVE THEN: until 5 Oct.

**Beat 3: they won the Champions League.** Note 0.44
- You see: a League Two club's name on the Champions League.
- Why: England's places were read from the table YOU were in. In League Two, the top of League Two went to Europe. Then one roll of the dice picked the winner.
- Number: *"134 → 0 in 600 seasons"* (L9676)
- **Careful.** That 134 is from a test with made-up club strengths. MEASURED on the 10 October version with more sensible strengths (themselves a GUESS): if you play in the Championship, one of its clubs won it about 1 season in 11. In League One, 1 in 30. In League Two, 1 in 61. So never say players saw it one season in four. Say "in our test".
- BEFORE: `ad867e776`, 5 Oct. `lib/star/careerFlow.ts` line 1439. SEEN. The awards look is the September one, which is right for that date.
- How: run that version's own seasons until it happens, save that career, then open it in the old game. Say on screen how many seasons it took.
- LIVE THEN: until 11 Oct.

**Beat 4: the cup was nearly a coin toss.** Note 0.114
- You see: a League Two club beat a Premier League club, again and again.
- Number: *"League Two beating a Premier League club 34% → 8%"* (L8334). MEASURED: 35 in 100 on the old code. Today it depends on the two clubs. In three pairings, League Two won outright in 3 to 10 of 100.
- BEFORE: `ad867e776`, 5 Oct. `lib/star/cups.ts` line 391. SEEN.
- LIVE THEN: until 20 or 21 Oct. The fix was not in the main version on the afternoon of 20 Oct, and it was by 03:13 on 21 Oct.

**How to film:** run and film. Beats 2, 3 and 4 are all in one old copy.

**Is it live today?** Yes. Every league is played (`lib/star/world/index.ts` line 30, `WORLD_LIVE = true`). SEEN.

**Harry (about 35 minutes):** 10 to camera with Mikey, 10 reading, 15 on a challenge: they each pick a League Two club, let today's game play ten seasons, and see who gets higher.

**The question:** What is the smallest club that could ever really win the Champions League?

**Shorts:** new: "Accrington Stanley won the Champions League" and "You finished 19th. Congratulations, you're promoted".

**Weakness:** it is screens and names more than football. Put a match clip between every beat, and get to the Champions League by minute four.

---

### 4. Should A Perfect Free Kick Ever Be Saved?

**Thumbnail:** one real frame: ball an inch from the top corner, keeper's glove on it. Ring on the glove. Words: SAVED?

**First 30 seconds:** the same free kick on 26 September, 5 October, 1 November and today. In, wall wanders off, saved, in. Then the question.

**The thread:** one free kick, taken again and again. Too easy, then silly, then too hard. Did we get it right?

**Beat 1: three in four went in.** Note 1.0 (its v0.14 part)
- You see: free kick after free kick go in. The keeper stands behind his own wall and watches.
- Why: the wall always stood in the middle, whatever the angle, and he never covered the other side.
- Number: 74 in 100, when the best in the Premier League scores about 12. *"a sensible player scored 74% of direct free kicks (real Premier League 2023/24: 3.9%; Ward-Prowse, the best, 12.4%)"* (L17711). Now 16 in 100 (measured 25 Dec, in `next-ten.md`).
- BEFORE: `6208a96c3`, 26 Sep 19:17. `lib/star/canvasEngine.ts`, `buildFreeKick`, line 2574. SEEN. Kicks must be aimed at the open side: random ones only go in 27 in 100. Look: paper men.
- LIVE THEN: until 26 Sep.

**Beat 2: the wall wandered off.** Note 0.34
- You see: the ball hits the wall, and two or three of them jog after it together.
- Why: the wall moved whenever the defence moved. Nobody had told them they were a wall.
- Number: *"Kicks where 2+ wall men moved: 160 of 344 → 1 of 171"* (L11044). MEASURED on the copy we would film: 86 of 171.
- BEFORE: `ad867e776`, 5 Oct 05:47. `lib/star/canvasEngine.ts` line 5402. SEEN. They go about 1.7 metres each (SEEN in the test's notes), so film close enough to see it. They jog, they do not sprint.
- LIVE THEN: until 7 Oct.

**Beat 3: the perfect one was saved.** Note 0.135, Leo
- You see: full power, right in the top corner, and he gets there.
- Why: he reacted so fast, and could reach so far, that the corner was never out of reach.
- Changed: he now falls short of the very top corner.
- Number: 11 in 100 to 79 in 100. *"Now it goes in about 4 times in 5 against any keeper (11% → 79% against a 92-rated keeper, measured)"* (L2160). MEASURED, only ten kicks: 2 of 10 then, 8 of 10 today.
- BEFORE: `df897d3f7`, 1 Nov 06:13. `lib/star/kindRules/freeKick.ts` line 303, no top-corner rule. SEEN. Look: close to today, so the date label matters.
- LIVE THEN: until 1 Nov.

**How to film:** run and film, all three. Aim every version's kick at the same spot, so the four clips can sit side by side.

**Is it live today?** Yes, no switch (`lib/star/kindRules/freeKick.ts` line 125 and `canvasEngine.ts` line 5958). SEEN.

**Harry (about 30 minutes):** 8 to camera, 7 reading, 15 on one live test: ten free kicks, all at the top corner, count them.

**The question:** Should a perfect top-corner free kick ever be saved?

**Shorts:** 4 (saved every perfect free kick), 8 (the wall ran away) and 11 (three in four went in). All three from one filming day.

**Weakness:** three beats, all the same picture. It may only fill six minutes. Do not stretch it.

---

### 5. This Defender Keeps Shooting At His Own Goal

**Thumbnail:** one real frame: the defender's foot on the ball, an arrow drawn towards his own keeper. No faces, so frame it from the feet or from high up.

**First 30 seconds:** he wins the ball and it goes straight at his own keeper. Twice. Then today: he clears it. Then: "None of these players know what sport this is."

**The thread:** each beat is a different player being daft. Their defender, your runner, you, then everyone.

**Beat 1: he shoots at his own keeper.** Note 0.25
- You see: a defender wins it in the box and the ball goes at his own goal.
- Why: the ball kept going the way it was already going, which was towards goal.
- Number: *"31 of 48 → 0"* (L12964), balls he won cleanly that then rolled at his own goal, in 4,800 chances. MEASURED: 13 of 19 on the old code, 0 today.
- BEFORE: `6b40fe0dc`, 2 Oct 23:38. `components/star/CanvasMatch.tsx` line 3718. SEEN. Look: paper men.
- He is on the OTHER team. Do not call him a team-mate.
- LIVE THEN: until 3 Oct.

**Beat 2: he runs back to the ball.** Note 0.39, Leo
- You see: you play him through, and he turns round and runs back towards you.
- Why: once his run finished, he forgot it. He went to where the ball was, and not where it was going.
- Number: he got to 35 of 242 balls to his feet. Today 116. MEASURED. The note: *"Ball to his feet: he gets it 14% → 48%; 9 m ahead 24% → 57%"* (L10226)
- BEFORE: `ad867e776`, 5 Oct. The new rule (`runMeetPoint`) is not in `lib/star/canvasEngine.ts` yet. SEEN.
- LIVE THEN: until 8 Oct.

**Beat 3: he shoots, and you swing your leg.** Note 0.32
- You see: your team-mate has a shot. Over on the other side, your own man kicks thin air.
- Why: the whole team shared one kick.
- Number: one kick for every player on the pitch. *"A team-mate's shot made YOUR figure kick"* and *"one shared kick timer"* (L11515)
- BEFORE: `ad867e776`, 5 Oct. `components/star/CanvasMatch.tsx` line 4302. SEEN.
- LIVE THEN: until 6 Oct.

**Beat 4: half the attacks were offside.** Note 0.93
- You see: a man a yard behind the last defender, the pass goes, nobody says a word.
- Number: *"48.5% of build-ups had an offside pass that was not called. Now 0 of 600"* (L6500)
- BEFORE: `247c20f2a`, 20 Oct 14:47, with the "Full highlights rebuild" setting turned on. `lib/star/fhr/toggle.ts` line 20 says off by default that day. SEEN.
- **NEVER REACHED PLAYERS BY DEFAULT.** It was only ever in the test setting. Say "in the version we were testing".

**How to film:** run and film. Beats 2 and 3 are in the same old copy as episodes 1, 3, 4 and 6.

**Is it live today?** Yes. Beat 4's setting is on for new phones. A phone that chose "off" before keeps its choice. SEEN. **Team-mates running on with the ball before they shoot (0.53) IS OFF**, so never say they shoot better now.

**Harry (about 40 minutes):** 10 to camera, 10 reading, 20 on one live match where he counts every stupid thing a team-mate does.

**The question:** Which player at your club makes you shout at the telly?

**Shorts:** 9 (half the attacks were offside). New: "This defender shoots at his own keeper".

**Weakness:** it is a list of jokes more than a story. It needs Harry's live match running all the way through to hold it together.

---

### 6. 20 Seasons Later, Nobody Had Got Any Older

**Thumbnail:** the same squad list twice, SEASON 1 and SEASON 20, the same ages ringed. Text only, no photos.

**First 30 seconds:** a 40-year-old in season 1, the same man still 40 in season 20. Then today's version, where he has retired and there is a kid in his place.

**The thread:** one whole career, start to finish, and everything that was wrong with it. The last beat is the end of the career.

**Beat 1: nobody aged.** Notes 0.31 and 0.44
- You see: a squad list, years apart, with the same ages.
- Why: only you had birthdays. For everyone else, the new season just set goals back to nought.
- Number: 40 years old, 20 seasons later, still 40. MEASURED on the old code. The note: *"after 20 seasons the squads are the same people at the same ages"* (L11832)
- BEFORE: `ad867e776`, 5 Oct. `lib/star/leagueSquads.ts` line 634 (goals only) and line 749 (only wonderkids get better, nobody gets older). SEEN.
- Today, be exact: *"Only your club ages until you play a Championship or Premier League season."* (note 0.59, L8600). Film a career that has been there.
- LIVE THEN: until 11 Oct.

**Beat 2: you won it every year.** Note 0.29
- You see: Ballon d'Or, Ballon d'Or, Ballon d'Or.
- Why: goals counted for so much that you did not need to win a trophy.
- Number: 70, now 4. *"70 → 4 in 213 seasons"* (L12231)
- BEFORE: `ad867e776`, 5 Oct. `lib/star/ballonDor.ts` line 259. SEEN. Look: the old results page. The 3D awards room came on 22 October, so it must not appear here.
- LIVE THEN: until 5 Oct.

**Beat 3: everybody got the same goodbye.** Note 0.33
- You see: two careers, two farewell matches, side by side, the same goals at the same minutes.
- Why: one fixed script for everyone.
- Number: *"same chances at 18' and 19', same rival goal at 84', all 0–1"* (L11349)
- BEFORE: `888590079`, 6 Oct 2026, the version before the fix (`494eefee2`). `app/star-dev/page.tsx` line 3812 in `f1cb8b31d`. SEEN.
- **NEVER REACHED PLAYERS.** Broken and fixed inside one update.

**Beat 4: then it deleted you.** Note 0.31
- You see: the end of a career. You press "Start a new career", and the old one is gone.
- Why: the new career was saved on top of the old one.
- Number: one button. *"used to delete the retired career, on the phone and in the cloud"* (L11750)
- BEFORE: `ad867e776`, 5 Oct. `components/star/Retirement.tsx` line 145. The button is SEEN. That it deletes is the note's word.
- Today: a Hall of Fame keeps every career. Its online copy needs a database step (GUESS that it is done), so show it on one device.
- LIVE THEN: until 6 Oct.

**How to film:** run and film. Build one long career with the old version's own season code, then open it. Careers of exactly 20 seasons only came in with note 0.31, so put the real season number on screen.

**Is it live today?** Yes, with the limit in beat 1.

**Harry (about 30 minutes):** 10 to camera, 10 reading, 10 reacting to one of his own finished careers.

**The question:** What age should a footballer have to retire in a game? (Or: who is the worst player to ever win the Ballon d'Or?)

**Shorts:** 7 (70 Ballon d'Ors), and 6 (406 million striker) as an extra laugh in the middle. New: "He's been 40 for 20 years".

**Weakness:** lists of names and numbers, very little football. It needs match clips from each stage of the career, or people leave.

---

## C. The 30 strongest single moments

"Run it" means the fault was found in that old version's code. Rows 23 to 30 were opened on 25 Dec too: seven are confirmed or explained, and row 27 is not.

| # | Note | What you see | Number | Before shot | Used where |
|---|---|---|---|---|---|
| 1 | 0.35 | Keeper upside down, head in the grass | 2,701 dives checked | Run it, `52ca9cac7`. Never reached players | Ep 1, short 12 |
| 2 | 0.32 | Keeper catches it, slides off, ball stays behind | 168 of 234 to 1 | Run it, `ad867e776` | Ep 1, short 10 |
| 3 | 0.10 | Keeper never moves for a penalty | 99.8% in | Run it, `a403414fb` | Ep 1 |
| 4 | 0.23, 0.24 | Every opponent misses in the same place | 0 of 600 went in | Run it, `feb8041b3` | Ep 2 |
| 5 | 0.44 | A League Two club wins the Champions League | 134 to 0 in 600 test seasons | Run it, `ad867e776` | Ep 3 |
| 6 | 0.25 | Defender shoots at his own keeper | 31 of 48 to 0 | Run it, `6b40fe0dc` | Ep 5 |
| 7 | 0.34 | The wall wanders off after the ball | 160 of 344 to 1 of 171 | Run it, `ad867e776` | Ep 4, short 8 |
| 8 | 0.16 | Keeper dives, then dives back | 174 of 200 to 0 (ours) | Run it, `9258090f8` | Ep 1 |
| 9 | 0.29 | 19th place gets promoted | 19th | Run it, `ad867e776` | Ep 3 |
| 10 | 0.135 | A perfect free kick is saved | 11% to 79% go in | Run it, `df897d3f7` | Ep 4, short 4 |
| 11 | 0.16 | A shootout is a black text box | 0 real kicks but yours | Run it, `9258090f8` | Ep 2 |
| 12 | 0.29 | Ballon d'Or after Ballon d'Or | 70 to 4 in 213 seasons | Run it, `ad867e776` | Ep 6, short 7 |
| 13 | 0.39 | You play him through and he runs back to you | 14% to 48% | Run it, `ad867e776` | Ep 5 |
| 14 | 0.31, 0.44 | A 40-year-old, 20 years on, still 40 | 40 and 40 | Run it, `ad867e776` | Ep 6 |
| 15 | 1.0 (v0.14) | Three in four free kicks go in | 74% to 16% | Run it, `6208a96c3` | Ep 4, short 11 |
| 16 | 0.32 | Team-mate shoots, your man kicks thin air | One kick shared by all | Run it, `ad867e776` | Ep 5 |
| 17 | 1.0 (v0.14) | Keeper saves over half of all penalties | 44% go in | Run it, `6208a96c3` | Ep 2 |
| 18 | 0.114 | League Two keeps beating the Premier League | 34% to 8% | Run it, `ad867e776` | Ep 3 |
| 19 | 0.16 | "Won 2–4" | 2 and 4 | Run it, 27 Sep between 17:32 and 20:31. Never reached players | Ep 2, extra |
| 20 | 0.93 | A yard offside and nobody calls it | 48.5% to 0 of 600 | Run it, `247c20f2a`, test setting on | Ep 5, short 9 |
| 21 | 0.33 | Every farewell is the same match | 0-1, every time | Run it, just before `494eefee2`. Never reached players | Ep 6 |
| 22 | 0.31 | "Start a new career" deletes the old one | One button | Run it, `ad867e776` | Ep 6 |
| 23 | 0.59 | 406 million for a non-league striker | 406m to about 300k | Run it, `1bbc085a3`, 19 Oct 01:32. MEASURED: 406.9m for a 17-year-old, five-star striker in the National League. The fix came within hours, and almost certainly no player saw it | Short 6 |
| 24 | 1.0 (v0.2) | Goalie mode shows one giant head | One head | Run it, `fbfa86fe3`, 21 Sep 03:35 (get it from GitHub, it is not in our copy). SEEN: the camera sat 0.75 m off the ground, then 7. Never reached players | Free. Same mode as Ep 1's "no grass", so space them out |
| 25 | 0.17 | Your photo goes in and comes out bald | None | Run it, `16838d645`, 28 Sep 02:36. SEEN, but the reason is not the one in short 13: the photo was cut out in an oval. Players had it for about eight hours. **Photo faces are off today** | Short 13, on hold |
| 26 | 0.44 | The camera films empty grass | A man parked 400 m off the pitch | Run it, `19a296df9`, 10 Oct 00:51. SEEN: `lib/star/matchView.ts` counted him when it framed the picture. Players had it until 11 Oct | Free. The best unused one here |
| 27 | 0.35 | The replay of your goal ends differently | None | **Not confirmed, don't use.** SEEN: the old replay used the same saved luck, so it was meant to end the same way. Only testers and admins had it | None |
| 28 | 0.19 | The commentator says the same line again | 8.3 repeats a match to 0.1 | Run it, `b3a9f58e6`, 26 Sep 03:26. SEEN: nothing remembered what he had said. MEASURED our own way, counting only the lines between chances: 12.5 repeats a match, then 0. Players had it until 27 Sep. Weak on mute | Extra in `kit/next-ten.md` |
| 29 | 1.0 (v0.6) | One advert makes you more famous than winning the FA Cup | +15 against +14. Now +3 | Run it, `88c1966e6`, 20 Sep 15:07. SEEN: `lib/star/dilemmas.ts` line 285, the video game cover. Players had it until 22 Sep. **Say the FA Cup, not the league:** on that version the league gave 25 (`lib/star/rating.ts` line 69). The 12 in our note came in with the fix | Free |
| 30 | 1.0 (v0.13) | An 18-year-old walks straight into Man City's team | Picked at once, same as at Barnet | Run it, `290529387`, 25 Sep 22:20. MEASURED: a brand-new 18-year-old is picked at both. SEEN: it never looked at who else was in the squad. He could still lose his place by playing badly, so don't say "every game" | Free |

**Left out on purpose:** the "one-on-one 9.8%" in note 0.1. It was only ever in an unfinished chance maker on 20 September. MEASURED: one-on-ones went in 79% of the time on every version players had that week.

---

## D. What the "one command" tool has to do

Give it a patch note number, a date or a version. It finds the version, runs it, films it, and shuts it down.

**Step by step**
1. **Find it.** Note number to version: use the table below, which someone has checked. For a new note, find the change that fixed it and take the version just before. Then a person opens the code and confirms the fault. A date on its own is not enough: several of these were fixed within hours.
2. **Copy it** into memory (`/dev/shm/old/<name>`), never into the project. All of the version's files, not only the code: old versions also read their own `data/` and `public/` folders.
3. **Link today's `node_modules`** (the add-ons the game needs). Nothing to install.
4. **Start it** on its own port, one version at a time.
5. **Set the scene:** the right chance, the same random numbers each time, the right spot in the season. A test page such as `/star-play-dev` is quickest for a single chance. Check by eye that it looks like the real match of that date.
6. **Film it** frame by frame with the clock in our hands (`scripts/film/vclock.mjs`), as the four July scripts do.
7. **Stamp it:** version, date, and three yes or no answers: is the fault there, is the look right, did players ever have it. Save that next to the film.
8. **Film today's game** the same way, for the AFTER.
9. **Stop it and delete the copy.**

**The versions it has to cover**

| Version | Date | What it is for | State |
|---|---|---|---|
| `de8efac17` | 24 Jul | The yellow oval keeper (Ep 1) | Already runs, filmed |
| `a403414fb` | 24 Sep 10:41 | Keeper never moves (Ep 1) | New |
| `6208a96c3` | 26 Sep 19:17 | 44% penalties (Ep 2), 74% free kicks (Ep 4) | New |
| `9258090f8` | 27 Sep 04:01 | Dives twice (Ep 1), text box shootout (Ep 2), every club a 60 (Ep 3) | New |
| `feb8041b3` | 1 Oct 15:34 | Rigged shootout (Ep 2) | New |
| `6b40fe0dc` | 2 Oct 23:38 | Defender shoots at his own keeper (Ep 5) | New |
| **`ad867e776`** | **5 Oct 05:47** | **Ten beats: ball left behind, wall, runner, your man kicks, 19th promoted, Champions League, cups, Ballon d'Or, no ageing, deleted career** | **New. Build this one first** |
| `888590079` | 6 Oct | Same farewell for everyone (Ep 6) | New |
| `52ca9cac7` | 7 Oct 21:55 | Head in the grass (Ep 1) | New |
| `247c20f2a` | 20 Oct 14:47 | Offside (Ep 5), test setting on | New |
| `df897d3f7` | 1 Nov 06:13 | Perfect free kick saved (Ep 4) | New |

So: one done, ten to do. With `ad867e776` alone you can film most of episodes 3 and 6, and half of 5.

**What could stop an old version (reading only, none of the ten has been started)**
- **Add-ons:** fine. All of them need the same add-ons as today. Only Next.js differs, by a tiny update (14.2.28 then, 14.2.35 now). SEEN. GUESS that it does not matter.
- **Keys:** they need the same two public Supabase keys as today. Without them, clubs show "no squad yet" and the players are invented.
- **Sign-in:** not needed. The versions from 24 September on let you play signed out when run on our own machine (`lib/star/devMode.ts`). SEEN.
- **The side menu** stopped the July pages from loading until it was made to wait. GUESS that the later ones are fine. Check it first.
- **Today's database under an old game:** players, clubs and photos are today's. So a squad on screen is not the squad of that date. Never say it is.
- **Do not let an old version write to the live database.** The March page counted a view when it opened. Block everything that saves, and stay signed out.
- **Crashes:** the tier list site of 31 March crashes when you drag (short 14). None of the versions above is known to crash.
- **Space:** the main disk has about 3 GB free, so everything goes in memory. Copies in memory vanish when the machine restarts, which happened on 25 December. One running copy takes about 3 GB of the 15, so never run two while another video is rendering.
- **The copy of the project here is cut short:** it cannot tell you when something went live. Ask GitHub.

---

## Things we say that are not true yet

**Off for players today. Never call these fixed:** shot power (0.53, short 5), Leo's keeper catches (0.123), the busier match around you (0.45), team-mates running on before they shoot (0.53). SEEN in `lib/star/gameplayVersion.ts` and `lib/star/leoUpdate.ts`.

**The shorts in `v81-devlog-shorts/next-ten.md`, after checking them (25 Dec):**
- **Reworded:** 9 and 12 now say "in the version we were testing". 14 no longer says "my" about March. 12 used to say the keeper saved it. He didn't, the ball is in the net.
- **On hold:** 13 (bald). Its reason is wrong, and photo faces are off today.
- **Look at the footage first:** 8 (the wall). They go about 1.7 metres, which may not look like "the school playground". It is also the other team's wall, not "my own wall".
- The version to film for all eleven is in a table at the bottom of that file.
