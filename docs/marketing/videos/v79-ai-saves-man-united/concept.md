# v79 I Gave Claude and ChatGPT the Man United Job (concept, 25 Dec 2026)
Harry: "ooo I like the F2 one- their mission, save manchester united from relegation or smth along those lines". Later: "don't use higgsfield for any videos also - just build".

**The idea:** three copies of Man United at Christmas. Claude runs one, ChatGPT runs one, and nobody runs the third. Who keeps them up?

## Route A, the one we are making: our own season
No game to buy and no voice. Harry pastes one message, we do the rest. Everything is in `season/`.
1. Both AIs get the same words (`season/RULES.md`) and write one full plan: team, style, January, orders.
2. The season is ours: the real table, the real 22 games, FC 27 ratings. Doing nothing keeps United up 59 times in 100. That is Opta's forecast from 20 December.
3. **The verdict is 10,000 seasons.** Whoever keeps United up more often wins. On screen it is a square of 100 x 100 dots for each side, green for up and red for down.
4. **The story is one season from start to finish:** the first one, counting from season 1, in which the nobody save goes down. That rule was written down before any plan existed, and it doesn't decide the winner.
5. Claude wrote the rules and built the season, so the first line of the message asks if any rule is unfair. The video says so on screen.

| Time | Picture | Words on screen |
|---|---|---|
| 0:00 | The real table, down to the bottom row. Both AIs with their model names | "Man United are bottom at Christmas. Their mission? Keep them up." |
| 0:06 | The last day in 3D, stopped as the ball leaves the boot | "ONE LAST DAY" |
| 0:11 | Nobody gets the job too: 100 little seasons, 59 green | "That's the number to beat." |
| 0:18 | Three rules over moving football | "Our own season. One plan each. Same luck in all three." |
| 0:30 | Both teams side by side, the men they disagree on lit up | Their real words |
| 0:42 | Game 1, first goal over the whole screen | Each AI's score guess, then the result |
| 1:00 | Games 2 and 3, each AI's style, then January | Why this style, why these signings, bid, yes or no |
| 2:00 | The run of games. Games that split the three saves are shown in full, the rest go by on cards | Table, three-line chart, result dots, right results out of 22 |
| last 3 minutes | The last day, nobody first. Then what they wrote for this moment | Final places |
| the end | PICK NOW, then 10,000 seasons, what each choice did, the series score | The last number is held back |

How long each game is on screen is a written rule, locked before either plan was played: `season/film/cut-rule.txt`.

**To finish it:** save ChatGPT's whole reply as `season/plans/chatgpt.txt`, then run `bash season/make-film.sh`. It plays the seasons, films the goals, draws the film and the short, adds the sound and checks both. It can be stopped and started again.

---

## Is it true? Yes
| Fact, checked 25 Dec 2026 | Source |
|---|---|
| Man United are 20th, bottom, 11 points from 16 games (2 wins, 5 draws, 9 defeats, 21-35) | [Wikipedia table](https://en.wikipedia.org/wiki/2026%E2%80%9327_Premier_League), games to 21 Dec · [Opta Analyst](https://theanalyst.com/articles/manchester-united-bottom-premier-league-table-christmas-arsenal-defeat), 20 Dec · [TNT Sports](https://www.tntsports.co.uk/football/premier-league/2026-2027/manchester-united-four-teams-bottom-christmas-survived-why-hope_sto23366653/story.shtml), 21 Dec |
| Two points from safety (Fulham, 17th, 13) | same |
| Manager: Mauricio Pochettino. Michael Carrick was sacked on 12 Nov | [Wikipedia, United season](https://en.wikipedia.org/wiki/2026%E2%80%9327_Manchester_United_F.C._season) · [RTE](https://rte.ie/sport/soccer/2026/1224/1604016-pochettino-wants-warriors-as-utd-formulate-plans), 24 Dec |
| Last three: Coventry H 3-1 win (5 Dec), Palace A 1-2 (13 Dec), Arsenal A 2-3 (20 Dec) | Wikipedia, United season |
| Next: Forest H, Sunday 27 Dec, 4.30pm | [Sky Sports](https://www.skysports.com/football/news/13626705/premier-league-boxing-day-games-hull-vs-liverpool-newcastle-vs-man-city-man-utd-vs-nottingham-forest-and-crystal-palace-vs-arsenal-talking-points), 24 Dec · RTE |
| Then: Sunderland H 30 Dec, Brighton A 2 Jan, Newcastle H 6 or 7 Jan (sources differ), Aston Villa A 16 Jan | [Premier League](https://www.premierleague.com/en/news/4675130/all-of-manchester-uniteds-fixtures-for-202627-premier-league-season) · Wikipedia |
| Last day: Fulham H, 30 May | Premier League |
| 30 of the last 34 teams bottom at Christmas went down. On 20 Dec Opta gave United a 41.3% chance of going DOWN, so a 58.7% chance of staying up | [Opta Analyst](https://theanalyst.com/articles/manchester-united-bottom-premier-league-table-christmas-arsenal-defeat), 20 Dec: "sees United go down in 41.3% of its season simulations" · [Sports Illustrated](https://www.si.com/soccer/supercomputer-predicts-man-utd-final-premier-league-standings-loss-at-arsenal), 20 Dec, prints the same table |

A YouTube title says United confirmed Pochettino's exit. No news source backs it, and he is quoted as manager on 24 Dec. Ignore it.
**Date rule:** always say "at Christmas". That stays true after they play on the 27th.

## Title and thumbnail
1. **I Gave Claude and ChatGPT the Man United Job** <- the pick
2. Can Claude or ChatGPT Save Man United From Relegation?
3. ChatGPT vs Claude: Who Keeps Man United Up?

Thumbnail: "20TH" huge on the left, the two AI logos in the middle, Harry on the right in a suit holding a phone. Two more for the test: (b) both final tables side by side, places covered; (c) the sacked screen, only if it happens. No club badge, no photo of a real player or manager.
Why "20TH": rival thumbnails for this topic mostly use a badge and a player's face. SEEN: 8 of them.

---

# Route B, if Harry buys the game (Football Manager 27)
The first plan, kept as it was. The same save copied three times inside the real game, with Harry clicking what each AI says. Kit: `kit/FILM.md`, `kit/teleprompter.html`, `kit/upload.md`.
**Status:** not tested. Nothing is filmed until the 45-minute free test in `kit/FILM.md` passes.

## The rules (short enough for one screen)
1. One save, copied three times: CLAUDE, CHATGPT, NOBODY.
2. Same pictures and same words to both. Fresh chat, no web search, both on High (Opus 5.6 and GPT-6.3 Astra).
3. Five turns. The AI picks the team, tactics and signings. Harry does exactly what it says.
4. No reloading a bad result.
5. NOBODY: the club's own assistant runs it. If that one stays up too, the AIs did not save United.
6. Higher finish wins. Level: more points, then goal difference.
7. If the board sacks an AI, its job ends there and the assistant finishes the season. The finish still counts.

**The honest limit:** it is one season each, so luck counts. The video says so on screen.

## The turns
| Turn | Date in the game | What the AI decides | League games after it |
|---|---|---|---|
| 1 | 26 Dec | Team, tactics, 5 transfer targets, its forecast | 2 |
| 2 | 1 Jan | Who to buy (3 at most), who to sell, changes | 5 |
| 3 | 1 Feb | Changes | 7 |
| 4 | 1 Apr | Changes | 7 |
| 5 | 29 May | Everything on one game, Fulham at home | 1 |

22 in all. United also have Champions League and FA Cup games; both saves play them the same way.

## The video, 9 to 11 minutes, no voice needed
| Time | Picture | Words on screen |
|---|---|---|
| 0:00 | The real table, camera drops to the bottom row | "Man United. Bottom at Christmas." |
| 0:08 | Two chats open side by side | "Two AIs just got the job." |
| 0:15 | Flash of both final tables, places covered | "One season each." |
| 0:25 | Save file copied three times | The rules, one at a time |
| 0:50 | Turn 1: both answers typed out | Their real words, then both teams on a pitch |
| 2:20 | First game, both live, split screen | Score and table |
| 3:20 | January | Bid, yes or no, fee, player |
| 5:00 | February to April | Three lines moving on one chart: Claude, ChatGPT, Nobody |
| 7:30 | Last day, both games live | The live table on the right |
| 9:00 | NOBODY first, then the loser, then the winner | Final places, each AI's forecast beside it |
| 9:40 | Harry's reaction, or the table | "One season each, so luck counts." Last words on screen: "Follow for more." |

What pulls people through: the three-line chart never leaves the screen after turn 1, and each AI ends every turn with one line to the fans.

## Who does what
**Only Harry can do these (by hand, on his laptop):**
1. Run the free test, 45 min.
2. If it passes, say yes or no to buying FM27.
3. Make the save and copy it three times.
4. Paste our messages and the screenshots into both apps, five times each.
5. Click what each AI says, and play the games. OBS records all of it.
6. Save every full answer, then upload the recordings, the answers and the final tables.
7. For the thumbnail: one photo in a suit with a phone.

**We build all of this without him:**
- the real table opening, the rules cards, the three-line chart, the team pitch graphics, the captions, the split screens, the sound, the full edit, thumbnails and Shorts, all in code;
- it can start now with blank [brackets]. The numbers and words go in from his files.

**We never make up:** a result, a table, or an answer from either AI. ChatGPT's words come from Harry's own app. Claude's do too, so both work under the same conditions. We may shorten an answer with "...", never reword it.

**Cannot be made without him:** the season itself. There is no honest version where we play both sides.

## Why Football Manager and not another way
- **Football Manager 27 (pick):** every choice is a list of words, which is what these AIs are good at. Harry's thumbs do not matter. A fan-made file sets the real table (see the test).
- **FC 27 career:** has official real-season start points, but we could not confirm one for United at Christmas, and Harry's own playing would decide games. Backup only.
- **Our own game:** Claude built it, so the pitch is Claude's home ground. Route A deals with that: every number is printed in the rules, both AIs get the same words, and the message asks first if any rule is unfair.

## Film this one first, or v77?
**This one first, if the free test passes.** United are bottom right now, and one win could move them off it on Sunday 27 Dec. It needs no judges and no two-hour builds. v77 is less tied to this week.
**If the test fails, film v77 first.** Its kit needs no extra game.
