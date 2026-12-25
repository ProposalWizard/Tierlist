# v77 filming kit: ChatGPT vs Claude make Football Manager 27

**The mission in both games (Harry, 25 Dec): save Man United from relegation.**
- REAL, checked 25 Dec 2026: the table, 11 points, 16 played, the 22 games left. Sources are at the bottom.
- INVENTED, and the video says so: every player, the £60m budget, how good each squad is.
- If United have played again before you film, change nothing. It is "the table at Christmas".

Nothing is faked: every build, message and play happens once, on camera (RUL-KIB-002, RUL-KIB-004). A broken game stays in.
Teleprompter: `teleprompter.html`. Round timer: `timer.html` (1/2/3 = round, Space = start, C and G = done, R = rules card). It also shows the real time each round started and stopped, and counts any pause. Keep that line in shot: HollowWolf's FIFA video stopped and started its clock, and you can see it (`ref-breakdowns/A6.md`).

## 1. Before the first Enter
- [ ] ChatGPT Plus + Codex app, and the Claude Code desktop app, both signed in.
- [ ] Models: **Opus 5.6** and **GPT-6.3 Astra**, **both set to High** (Codex stops at High on Harry's app, 25 Dec, so Claude comes down from Extra). Film both pickers.
- [ ] Both apps set so they edit files and run things without asking. If one still asks, click Allow. That is not a message.
- [ ] Two EMPTY Desktop folders, `fm27/claude` and `fm27/gpt`. Not inside the Knowitball project.
- [ ] OBS: Claude left, Codex right, webcam bottom right, timer top middle. 1080p. New file every 10 minutes. **Record as MP4** (OBS → Settings → Output → Recording → Recording Format), because our upload page refuses MKV. Do a 10-second test clip first.
- [ ] Phone on Do Not Disturb. Paper and pen.
- Judges are NOT needed today.

## 2. The day, from the first Enter
| Time | What | Length |
|---|---|---|
| 0:00 | Round 1. Claude first, then ChatGPT within 5 seconds. Check in every 10 min | 60 min |
| 1:00 | First play of each, 3 notes each. Send round 2, ChatGPT first | 15 + 30 min |
| 1:45 | Quick play. Send round 3, Claude first | 10 + 30 min |
| 2:25 | The 8 challenges on both games (22-game mission, mostly instant results) | 60 min |
| 3:25 | Zip both folders, upload them + the OBS files (Admin, Marketing, Uploads) | 30 min |
| later | Claude puts Game A and Game B online. Judges play when free | 30 min each |
| after scores | Reveal, ending and opening lines (DJI) | 30 min |

At 0:00 on the timer press Stop. Whatever is in the folder is the game.

**The same shot after every round (3 times, about a minute each).** In each game: say "This is Claude's game" or "This is ChatGPT's game", start the next match, and take your hands off for 10 seconds at normal speed. Played back to back, people see each game grow. Tikoco's FIFA 27 video does it with one walk out of the same tunnel, three times (`ref-breakdowns/A5.md`).

## 3. The messages (copy exactly, both get the same words)

### Message 1 (round 1, 60 min)
**Main way: the opening in `START-PROMPT.md`.** Claude writes the prompt on camera, ChatGPT checks it for fairness, both get the final version. Add about 10 minutes before 0:00. The prompt below is the backup.
```
Build Football Manager 27: a football management game in the style of Football Manager, that I play in Chrome on a laptop.

The mission: I take over Man United at Christmas. They are bottom of the Premier League. I have 22 games to keep them up.

Start from exactly this table (position, club, played, won, drawn, lost, goals for, goals against, points):
1 Arsenal 16 11 4 1 28 14 37
2 Man City 16 9 4 3 32 21 31
3 Brighton 16 9 3 4 32 11 30
4 Liverpool 16 8 5 3 23 16 29
5 Leeds 16 7 6 3 22 12 27
6 Brentford 16 6 7 3 29 17 25
7 Aston Villa 16 6 7 3 29 23 25
8 Newcastle 16 7 4 5 25 21 25
9 Hull 16 6 6 4 22 16 24
10 Chelsea 16 7 2 7 30 29 23
11 Bournemouth 16 6 5 5 22 22 23
12 Spurs 16 5 5 6 17 17 20
13 Nottingham Forest 16 4 6 6 17 21 18
14 Everton 16 4 6 6 18 23 18
15 Coventry 16 5 1 10 17 34 16
16 Sunderland 16 3 5 8 14 25 14
17 Fulham 16 2 7 7 15 23 13
18 Crystal Palace 16 3 3 10 22 38 12
19 Ipswich 16 3 3 10 18 35 12
20 Man United 16 2 5 9 21 35 11

Man United's 22 games, in this order (H = home, A = away). The first one is on Sunday 27 December 2026:
Nottingham Forest H, Sunderland H, Brighton A, Newcastle H, Aston Villa A, Liverpool H, Brentford A, Chelsea H, Brighton H, Nottingham Forest A, Arsenal H, Sunderland A, Everton H, Man City A, Hull H, Ipswich A, Crystal Palace H, Coventry A, Bournemouth A, Leeds H, Spurs A, Fulham H.

It must have:
- a start screen that gives me the Man United job and shows the table;
- a squad of at least 18 players per club, each with a position, age, ratings, a wage and a value;
- a tactics screen: pick a formation, a style of play and my starting eleven;
- a January transfer window with £60 million to spend: I can bid for any player in the league, and clubs and players can say no;
- match day: a match I can watch from above, with 22 moving players, a ball, a score, a clock and commentary, plus a speed control and an instant result button;
- my choices must matter: a better team, better tactics and the right positions should win more;
- a fair fight: if I do nothing, United should usually go down. If I choose well, they should usually stay up;
- the rest of the season: results for every other match, every club plays 22 more games, injuries or tiredness, and the bottom three go down;
- an ending that tells me if United stayed up;
- a board that judges me: it can sack me if I do badly;
- news or messages that react to what I do.

Rules:
- Make everything yourself in code in this folder. Free code libraries are fine. Do not download data, pictures, sounds or fonts.
- Invent every player and every manager. No real people. Real club names in their colours are fine. No real club badges and no Football Manager logos.
- When you finish it must work by opening index.html in Chrome. If it needs a small local server, put a start file in the folder and tell me the one thing to double-click.
- Write HOW-TO-PLAY.txt.
- Work on your own until it is done. Do not ask me questions: make the call yourself.
```

### Message 2 (round 2, 30 min)
```
I played it. The three worst things: 1) ... 2) ... 3) ... Fix these, then anything else that makes it play more like Football Manager 27. Same rules as before.
```

### Message 3 (round 3, 30 min)
```
Last round. Make me want to play one more game: more drama on match day, a relegation fight I can feel, a dressing room and a board that react to me, and screens that look like a real 2027 game. Keep everything that works. Same rules as before.
```

| When | Type exactly |
|---|---|
| It asks a question | `Your call. Keep going.` |
| The game will not open | `It won't open. Fix it.` (the time comes out of that round) |
| A plan limit stops it | Buy credits if you can, pause BOTH timers, say it on camera |

## 4. The score: 100 points

### The 8 challenges: 40 points (Harry, both final games, 5 points each, pass or fail)
| # | Challenge | Pass if | Claude | ChatGPT |
|---|---|---|---|---|
| 1 | Take the job | It opens, I am Man United's manager, and the table says 20th, 16 played, 11 points | | |
| 2 | Take the mick | I bid £1 for the league's best player and get told no | | |
| 3 | Make a signing | A real bid is accepted, and he starts my next game | | |
| 4 | Watch a goal | I see the ball go in, and it matches the score | | |
| 5 | Be an idiot | My striker goes in goal and I lose that game | | |
| 6 | The mission | I play all 22 games, trying to win. The game says if United stayed up, and the final table agrees | | |
| 7 | Do the maths | 11 points + my results (3 a win, 1 a draw) = United's final points | | |
| 8 | Get sacked | A new save, losing on purpose. The board sacks me before the season ends | | |

**Number 8 is a secret in the video.** The card shows a padlock until you get there, so do not name it in the rules or in a post.
Challenge 5 is one game, so luck counts. Same for both, no second go.
Do challenge 5 in a throwaway save, so it does not cost points in the mission.
**Challenge 6 tests the game, not you.** Going down still passes if the game gets it right. Write down United's finish in both games: Claude's [POSITION, POINTS], ChatGPT's [POSITION, POINTS]. The video shows it, but it is not scored.

### The blind judges: 60 points
- Mikey, Leo and one mate who plays Football Manager. Game A and Game B, 10 minutes each, screen recorded (as MP4).
- **Both games: Man United are bottom at Christmas. Keep them up.** Use the instant result button to get through the 22 games. If 10 minutes runs out, write down United's place at that moment. Shown in the video, not scored.
- Marks out of 10 for **Looks · Easy to use · Feels like Football Manager**. All 9 marks (out of 90) x 2/3 = out of 60.
- They send the scores BEFORE the reveal. Then ask on camera: "Which one do you think Claude made?"
- Coin flip for which is Game A, filmed. Mikey starts with A, Leo with B, the mate with A.
- Draw: "Which one would you play again?" Two out of three wins.

**Message for the judges:**
> Can you judge something for a video? 30 minutes, on a laptop, whenever you're free. Two AIs each made a Football Manager game. I'm not telling you which made which, so please don't look it up. Play Game A and Game B for 10 minutes each. In both, Man United are bottom at Christmas and you have to keep them up. There's an instant result button, so you can get through the season. Tell me where United finished, or where they were when your time ran out. Record your screen and your face and say what you think out loud. Then give each one marks out of 10 for Looks, Easy to use, and Feels like Football Manager, and send me the marks before we talk about it.

## 5. Shots besides the screen
- To camera (DJI): O1, O4, R1, R2, V1 to V4, X1, X2.
- Coin flip on the phone, before any judge plays.
- **Two screenshots for the thumbnail: the best match moment in each game, full screen, after round 3.** The first-choice thumbnail ("2 HOURS EACH") is empty without them.
- Your face for the thumbnail: shocked, hand over eyes, head in hands (sacked).

## 6. Where the real facts come from (checked 25 Dec 2026)
- Table, record, results: [Wikipedia, 2026-27 Premier League](https://en.wikipedia.org/wiki/2026%E2%80%9327_Premier_League) (games to 21 Dec) · [Energy Radio table](https://energyradio.uk/premier-league-table-christmas-2026-arsenal-top-man-utd-bottom/) (20 Dec) · [Opta Analyst](https://theanalyst.com/articles/manchester-united-bottom-premier-league-table-christmas-arsenal-defeat) (20 Dec).
- The 22 games: [Premier League fixture list](https://www.premierleague.com/en/news/4675130/all-of-manchester-uniteds-fixtures-for-202627-premier-league-season). Some dates have moved; the order here is the league's own.
