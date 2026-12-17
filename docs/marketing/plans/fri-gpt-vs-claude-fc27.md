# FRIDAY 18 Dec: ChatGPT vs Claude build FC 27 (v63)

Board card: `idea-gpt-vs-claude-fc27`. Research: `docs/marketing/videos/v63-gpt-vs-claude-fc27/saturation.md`.
Written 17 Dec 2026, 05:30 UTC. Every build in this video really happens, on camera, nothing faked (RUL-KIB-002,
RUL-KIB-004). If a game breaks, the break is in the video.

## FIRST THING THURSDAY MORNING: what Harry buys (he has no GPT access yet)

**Buy ChatGPT Plus. About £20 (US$20) for one month. Cancel it after the video if you want.**
Sign up at chatgpt.com → Upgrade → Plus. Then install the **Codex app** (OpenAI's coding agent, included with Plus)
and sign in with the same account. 15 minutes.

Why Plus, not the API (the pay-per-use developer key):

| | ChatGPT Plus + Codex app | The API key, run here in the cloud |
|---|---|---|
| Cost | £20 flat, known before you start | pay per word the AI reads and writes; a 2-hour agent build is hard to predict (REASONED: likely $10-40, could be more) |
| Like for like | Codex app against the Claude Code app: each company's own coding agent, on the same laptop | GPT would run inside Claude's own workspace |
| Honest on camera | you press send on both, on your screen, in one recording | Claude would be running its own rival: viewers would not trust it |
| What viewers use | the plan most viewers have; "bro has unlimited credits" is a top comment in the niche | almost no viewer uses the API |
| Setup | sign up, install, sign in | a key through the secure credential form, plus setup work |

**The one risk:** Plus has usage limits. A 2-hour build could hit one. That is shown on screen as the rule says. If the
12:30 test already hits a limit, upgrade to Pro for that month (far dearer; only then).
**Check at sign-up (NOT CHECKED):** the newest GPT (the board says Astra 6.3) is in the Codex model list on Plus. If
the top model is Pro-only, use the newest Plus model and say so on screen. Say your Claude plan on screen too, so
the plans are out in the open.

## 0. The answer in five lines

1. **The idea is proven but crowded.** The precedent got 1.6M. About 25 copies exist. The exact Astra vs Fable one
   got 1,708 views three weeks ago. So we do not win on the title. We win on how we run it.
2. **Our edge:** proper coding agents (Claude Code against Codex), 2 hours each, and **blind judges** (Mikey, Leo and
   one mate who plays FC). Harry says on camera he is biased, because he builds a football game with Claude every day.
3. **Viewers can play both games.** It is the top comment ask on every video in the niche.
4. **Length about 13 minutes.** Precedents ran 9 to 14 minutes.
5. **Harry films on Thursday afternoon and evening.** Claude cuts overnight. Harry checks Friday morning. Post Friday
   18:00 UK.

## 1. The rules of the challenge

| Rule | What it is | Why |
|---|---|---|
| Same prompt | One prompt, word for word, written by us (section 4), shown on screen in full. | Tikoco had ChatGPT write the prompt. That favours one side. Ours is neutral. |
| Same time | 3 rounds: 60 min, 30 min, 30 min. 2 hours each at most. | "Give them more time" is a top comment. 2 hours still fits one afternoon, because both run AT THE SAME TIME. |
| Same number of turns | 3 messages each. Round 1 = the prompt. Round 2 = Harry's 3 notes. Round 3 = the same "make it feel like FC" message. | Equal help. |
| If the AI asks a question | Harry replies only: "Your call. Keep going." It does not count as a turn. | No hidden coaching. |
| If the game will not open | One message: "It won't open. Fix it." It comes out of that round's time. | A broken game is a real result. |
| If a plan limit stops it | Say it on screen. That is its result for the round. | Honest. "Bro has unlimited credits" is a top comment. |
| Best model, highest setting | Each on its newest model at the highest effort Harry's plan allows. The plan and model names go on screen. | Fairness doubt in comments: "why not premium Claude". |
| No outside files | Everything made in code. Free code libraries are allowed. No downloaded models, images, sounds, badges or EA logos. | Fair, and keeps us clear of RUL-KIB-003. |
| Who judges | Blind panel: Mikey, Leo and one mate who plays FC. Games labelled A and B only. Plus a ladder of challenges filmed live. | Harry is not neutral. |

## 2. How it is actually run

**Claude:** Claude Code (the desktop app) on Harry's laptop, model Fable 5.2 if his plan has it.
**GPT:** the Codex app (OpenAI's coding agent) on Harry's laptop, model GPT Astra 6.3 (the board's name; check the
picker on the day).

Both work in their own empty folder on the laptop: `Desktop/fc27/claude` and `Desktop/fc27/gpt`.
Both run at the same time, side by side on screen.

**What Harry needs (CHECKED by name only):** no OpenAI key exists in this environment (no `OPENAI` variable), and
Harry has no GPT access yet (17 Dec). GPT runs on Harry's laptop through his new Plus account (see the top).

| Need | Status | Cost |
|---|---|---|
| ChatGPT Plus (includes Codex) | Harry buys it Thursday 09:00 | about £20 for one month |
| Codex app installed and signed in | Harry, Thursday 09:15 | included |
| Claude Code desktop app, signed in, Fable 5.2 in the model list | NOT CHECKED | his current plan |
| OBS (screen recorder) with a webcam scene | he has it (playtest-video skill) | free |
| A phone timer or the timer overlay | Claude makes it | free |
| Mikey, Leo + one FC-playing mate free Thursday 18:00 to 20:00 | NOT CHECKED | free |

## 3. What gets built

A playable FC 27-style football game in the browser. 3D pitch, two teams, keyboard controls, AI opponents, keepers,
a clock and a score, a menu. Section 4 is the full list.

After the run, Claude puts each game online as a private link, labelled Game A and Game B (no name inside the link).
The judges play those. After the video is out, Harry decides whether the same two games go on knowitball.co.uk for
viewers ("play both yourself"). That needs a deploy, so it is Harry's yes.

## 4. The prompt (word for word, both get this)

> Build FC 27: a football game in the style of EA SPORTS FC, that I play in Chrome on a laptop.
>
> It must have:
> - a 3D match on a full-size pitch with a TV-style camera like FC;
> - two teams (11 a side if you can; if not, say how many);
> - I control the player nearest the ball and can switch player;
> - keyboard controls for move, sprint, pass, through ball, shoot (hold for power), tackle and one skill move;
> - opponents run by the computer that really try to win the ball and score;
> - goalkeepers that move and dive to save;
> - a score and a match clock (two 3-minute halves is fine), a kick-off after a goal, half time and full time;
> - a main menu where I pick my team and the other team.
>
> Rules:
> - Make everything yourself in code in this folder. Free code libraries are fine. Do not download 3D models,
>   pictures, sounds or fonts.
> - No real club badges and no EA logos. Made-up teams, or real team names in their colours, are fine.
> - When you finish it must work by opening index.html in Chrome. If it needs a small local server, put a start file
>   in the folder and tell me the one thing to double-click.
> - Write HOW-TO-PLAY.txt with the controls.
> - Work on your own until it is done. Do not ask me questions: make the call yourself.

**Round 2 message (same shape for both, Harry fills the three lines from his own playtest):**

> I played it. The three worst things: 1) … 2) … 3) … Fix these, then anything else that makes it play more like
> FC 27. Same rules as before.

**Round 3 message (identical for both):**

> Last round. Make it feel like FC 27: a replay after a goal, a goal celebration, a crowd that reacts, and smoother
> controls. Keep everything that works. Same rules as before.

## 5. How it is scored fairly (100 points)

**A. The ladder: 40 points.** Harry plays each final game, filmed. 8 challenges, 5 points each, pass or fail. Harder
as it goes (Tikoco's ladder shape, which carried his video).

| # | Challenge | Pass if |
|---|---|---|
| 1 | It opens | the menu appears in Chrome without fixing anything |
| 2 | Kick-off and a pass | the ball reaches a team-mate |
| 3 | They want the ball | an opponent wins it off you within 60 seconds |
| 4 | Score a goal | any goal, inside 3 minutes of trying |
| 5 | The keeper saves one | a real dive or a catch |
| 6 | The skill move | it does something you can see |
| 7 | Full time | the clock ends and a result shows |
| 8 | The solo goal | from the halfway line to a goal, no pass, inside 5 tries |

**B. The blind panel: 60 points.** Mikey, Leo and one mate who plays FC every week. Each plays Game A and Game B for
5 minutes, in a random order. They do not know which AI made which. Each scores each game 1 to 10 on:
Looks · Controls · Feels like FC 27. 3 judges × 3 marks × 10 = 90 a game, scaled to 60 (× 2/3).
Judges write the scores BEFORE the reveal. They film them on paper or on the score page.

**Tie-break:** each judge answers "which one would you play again?"

**Not in the score:** Harry's opinion, and how long each AI took. Both are shown, not scored.

## 6. Episode structure (target 13:00)

| Time | Beat | What is on screen |
|---|---|---|
| 0:00 | **Cold open.** 6 seconds of the best moment from each final game, then Harry: "I've built a football game with Claude for five months. So today I'm not allowed to judge." | game clips, facecam |
| 0:20 | **The test.** "ChatGPT and Claude get the same prompt, two hours, three messages, to make FC 27. Then three people who don't know which is which decide." | rules card |
| 0:50 | **The prompt** on screen, highlighted line by line. Both sent at the same second. | screen, timer |
| 1:30 | **Round 1, building.** Time-lapse of both side by side. Harry check-ins (what each one is doing, which is faster). | split screen, facecam corner |
| 3:00 | **Round 1, first play.** Open each. Ladder 1 to 3. Honest first reactions. | screen + facecam |
| 5:00 | **Round 2.** Harry's three notes for each, on screen. Time-lapse. Replay. | screen |
| 6:30 | **Round 3.** "Make it feel like FC." Time-lapse. The final games. | screen |
| 7:30 | **The ladder, 4 to 8.** The solo goal is the climax. | screen + facecam |
| 9:30 | **The blind panel.** Mikey, Leo, the mate: each plays A and B, reacts, writes the scores. | their faces + screens |
| 11:30 | **The reveal.** Scoreboard fills: ladder + panel. Which AI was A. | scoreboard graphic |
| 12:30 | **The end.** "Play both yourself, link below. Which one won for you?" Follow for more. | end card (RUL-KIB-005) |

Chapters: Intro · The rules · Round 1 · Round 2 · Round 3 · The ladder · The blind test · The result.

## 7. Every shot Harry films

| # | Shot | Camera | How long to film | Used |
|---|---|---|---|---|
| S1 | Intro + rules, to camera | DJI on a tripod, Harry's desk | 15 min (several takes) | 1:00 |
| S2 | The whole build session: both apps side by side + webcam corner + timer | OBS, one long recording, split every 10 min | about 3 h (runs by itself) | 3:00 as time-lapse |
| S3 | Live check-ins while it builds ("Claude's planning, GPT already writing code") | OBS webcam scene | 10 × 1 min, whenever something happens | 1:00 |
| S4 | First play of each game, rounds 1 and 2 | OBS screen + webcam | 4 × 8 min = 32 min | 2:30 |
| S5 | The ladder on both final games | OBS screen + webcam | 40 min | 2:00 |
| S6 | Blind panel: each judge plays A and B and writes scores | their laptop/phone + their face (call recorded, or in person on the DJI) | 3 × 15 min = 45 min | 2:00 |
| S7 | Reveal reaction + outro | DJI | 10 min | 0:45 |
| S8 | Thumbnail photos: shocked, laughing, pointing left | DJI stills or phone | 5 min | thumbnail |

**Green screen: not needed.** The facecam sits in a corner over the screen. **DJI:** use it for S1, S7 and S8 (and S6
if the judges come round). OBS at 1080p, 6,000 kbps, split files every 10 minutes (each about 450 MB). The uploader
takes 500 MB a file at most (patch note 0.107h).

Total Harry time: about 5 to 6 hours, most of it waiting while the AIs build.

## 8. Title, thumbnail

**Titles for the A/B test** (both say what you get; the second is the strong claim with our edge):
1. **ChatGPT vs Claude Build FC 27 (Blind Tested)**
2. **I Let ChatGPT and Claude Build FC 27. The Blind Test Was Brutal.**
Backup, once the result is known: "Claude/ChatGPT Built a Better FC 27 in 2 Hours" (only the true one).
Do not put model numbers in the title. The 1,708-view copy did; the 1.6M one did not.

**Thumbnails (3 for Test & Compare, real frames from the builds only, RUL-KIB-002):**
1. **Niche shape, honest:** the two logos on top, a split of REAL frames from Game A and Game B, a red "VS".
2. **The edge:** "BLIND TEST" in big letters on the left, two game frames labelled A and B, Harry's face on the right
   with a hand over his eyes.
3. **The result:** a football scoreboard "CLAUDE ? – ? GPT" over the winning game's frame (real numbers once known),
   Harry's face right.
Every competitor uses AI-made player renders that are not the real game. We use real frames. It may click a little
less; it is honest. The thumbnail lab runs these in rounds (PRO-KIB-005).

## 9. Script beats (the spoken lines, kept loose: this is a reaction video)

- **Line 1 confirms the click:** "ChatGPT and Claude get the same prompt and two hours to build FC 27. And I'm not
  allowed to pick the winner."
- **Why:** "I build a football game with Claude every day. I'm biased. So three people who don't know which is which
  will judge it."
- **The rules** in one breath, the card on screen.
- **Check-ins:** say what each AI is doing, and who is ahead on time. Never pretend to know what you don't.
- **First play:** react honestly. A broken game is funny and real.
- **Round 2 notes:** read the three notes out. Same tone for both.
- **The ladder:** name each challenge before you try it. The solo goal gets the build-up.
- **The panel:** let them talk. Do not lead them.
- **The reveal:** the scoreboard, then "so was I right to be biased?"
- **The end:** "Both games are free to play, link in the description. Tell me who won for you." Then "Follow for more."

## 10. Friday timeline from Thursday morning

| When (UK) | Who | What | Length |
|---|---|---|---|
| Thu morning | Harry | Bellingham follow-up goes out (separate plan) | |
| Thu 05:30-11:00 | Claude | Make the timer overlay (two clocks), the rules card, the score page for the judges (Game A / Game B, 1 to 10 boxes), the scoreboard graphic, the OBS layout sketch | done before Harry starts |
| **Thu 09:00** | Harry | **Buy ChatGPT Plus (about £20), install the Codex app, sign in.** | 15 min |
| Thu 12:00 | Harry | Check: GPT Astra 6.3 (or the newest) in Codex's picker, Claude Code signed in, Fable 5.2 in its picker. Make the two empty folders. | 30 min |
| Thu 12:30 | Harry | 2-minute OBS test recording. Check sound, both windows visible, webcam corner. | 15 min |
| Thu 13:00 | Harry | Film S1 (intro, rules) on the DJI | 15 min |
| Thu 13:30 | Harry | **Send round 1 to both at the same second.** OBS running. Check-ins as it builds. | 60 min |
| Thu 14:30 | Harry | Play both (S4). Write 3 notes each. Send round 2. | 15 + 30 min |
| Thu 15:15 | Harry | Play both. Send round 3. | 10 + 30 min |
| Thu 16:00 | Harry | The ladder on both (S5) | 40 min |
| Thu 16:45 | Harry | Zip both folders, upload them and the OBS files (Admin → Marketing → Uploads) | 30 min |
| Thu 17:15 | Claude | Put Game A and Game B online as private links (coin flip for which is A, written down before the panel) | 30 min |
| Thu 18:00-20:00 | Mikey, Leo, mate | Blind panel (S6), filmed | 45 min each, in parallel |
| Thu 20:00 | Harry | Reveal reaction + outro (S7), thumbnail photos (S8), upload | 20 min |
| Thu 20:30-Fri 07:00 | Claude | Watch every file (screen-video skill), pick the moments, rough cut v1 with chapters, overlays and captions, thumbnail lab round 1, upload copy | overnight |
| Fri 08:00 | Harry | Watch cut v1, notes in the Studio | 45 min |
| Fri 12:00 | Claude | Cut v2, 3 thumbnails, title A/B, description with the game links | |
| Fri 15:00 | Harry | Final check, pick thumbnails | 20 min |
| **Fri 18:00** | Harry | **Post.** Thumbnails into Test & Compare. Pin a comment: "Which one would you play?" | 10 min |

**Build times (REASONED from the precedents, not measured by us):** Tikoco's ChatGPT took 40 min, his Claude took
1 h 40 for the first build. So our 60-minute round 1 may stop an AI mid-build. That is the rule; it is shown.

## 11. What Claude can prepare now vs what must happen live

**Claude, now (Thursday morning, before Harry starts):**
- The prompt and the two round messages (done, section 4).
- The timer overlay, rules card, score page and scoreboard as pages Harry opens in Chrome.
- The OBS layout: one scene, two app windows half and half, webcam bottom right, timer top middle.
- The thumbnail lab file and round 1 plan; the description and chapters template.

**Must happen live (Harry):**
- Every build, every message, every playtest, every judge. Nothing is re-done for the camera.
- If a take fails (a game breaks on the panel), it stays in.

## 12. Honesty checklist (RUL-KIB-002 / RUL-KIB-004)

- Both builds are real, run once, on camera. No second tries outside the three rounds.
- Model names and plans shown exactly as the pickers show them.
- Time-lapses say "sped up ×20" on screen.
- Harry's bias said out loud. The coin flip for A/B written down before the panel.
- Thumbnails use real frames only.
