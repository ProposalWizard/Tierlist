# v79 filming kit: Claude and ChatGPT get the Man United job
> **Route B, if Harry buys the game.** The version we are making is Route A, our own season: see `../season/` and `../concept.md`.

Nothing is faked (RUL-KIB-002, RUL-KIB-004). Bad results stay in. No reloading.
No voice needed. If you want to talk over it, use `teleprompter.html` after the season is done.

## 1. The free test first (45 min, costs nothing)
We need Football Manager to start with United bottom on 11 points. A fan-made file says it does this. NOT TESTED by us.
1. On Steam, install the **Football Manager 27 Demo**. It is free and lasts six months of game time.
2. Get the file **"Real fixtures and results, England 26/27"**: https://sortitoutsi.net/content/78409/premier-league-2627-real-results . The search result says its results are correct to 24 Dec. We could not open the page ourselves, so read its instructions there. It is a stranger's download: scan it before you open it.
3. Put it in `Documents\Sports Interactive\Football Manager 27\editor data`.
4. New career. Tick the file. Load only England. Take Man United.
5. If it starts in November, go on holiday until **26 December**.
6. Look at the table. Send Claude a screenshot.

| What you see | What we do |
|---|---|
| United 20th, 16 played, 11 points | It works. Go to step 2 |
| United in the bottom three, but different numbers | Still fine. The video shows the save's own numbers next to the real ones |
| United not in trouble, or the file will not load in the demo | Tell Claude. Film v77 first. Do not buy the game |

While you are there, two quick checks:
- Set a team, go on holiday for one match, come back. Did it play **your** team? One guide says the assistant takes over, so it may not.
- Can you see an "Instant Result" button before a match?

## 2. What it costs (your yes needed first)
- **Football Manager 27 on Steam: £39.99 today, normally £49.99.** Seen on Steam's UK store, 25 Dec. We do not know when the sale ends.
- Or **PC Game Pass, about £10.99 a month**. It is reported to include FM27. NOT CHECKED: whether the fan-made file works there. Steam is the safer pick.
- The demo is only for the test. It may stop before the season ends.
- Your laptop needs Windows 10 or 11, 6 GB of memory (12 is better) and 20 GB free.
- No need for the extra "In-Game Editor".

## 3. Set up (30 min)
- [ ] Claude Code on **Opus 5.6** and Codex on **GPT-6.3 Astra**, both on **High**. Fresh chats, empty folders. Film both pickers.
- [ ] No web search in either. If an app looks something up, say so on screen.
- [ ] OBS: the game full screen in one scene, both chats side by side in another. 1080p. New file every turn.
- [ ] In the game: make a manager called **A Manager**. Same basic settings, no famous background.
- [ ] Stop on **26 December**, before Forest. Save as `UNITED-START`. Then "Save as" three times: `CLAUDE`, `CHATGPT`, `NOBODY`.
- [ ] Take the 8 pictures below from `UNITED-START`, once. Both AIs get the same 8.

**The 8 pictures:** 1 league table · 2 squad list with positions and ratings · 3 squad list with fitness and injuries · 4 the current tactic · 5 next 6 fixtures · 6 the board's targets · 7 transfer and wage budget · 8 players the scouts suggest (first 30)

## 4. The day
Times are a guess until the test is done.
| What | How long |
|---|---|
| Turns: 5 each, about 12 min | 2 hours |
| Games: instant result, about 28 each with the cups | 3 hours. Much less if holiday keeps the AI's team |
| Four live matches: first game and last game, both saves | 40 min |
| The NOBODY save: go on holiday to the end of the season | 15 min |
| **Total** | **about 6 hours. Split it over two evenings** |

**For every turn:**
1. Flip a coin for who goes first in turn 1. Then swap every turn.
2. Paste the message and the pictures. Same words to both.
3. Copy the whole answer into `claude-turn-1.txt` or `chatgpt-turn-1.txt`. Do not tidy it.
4. Do exactly what it says, on camera. Set every order before you play.
5. Play to the next date.

**When something goes wrong:**
| When | Do this |
|---|---|
| A player is hurt or banned | Next name on the AI's own backup list |
| It names a player you do not have, or a button that is not there | Send: `That isn't possible. Give me one replacement order.` Once only |
| A club says no to a bid | Bid up to the AI's top price, then go to its next target |
| Anything else pops up (press, contracts, chats) | Let the assistant handle it, in all saves |
| The board sacks an AI | Film it. Its job is over. Holiday to the end of the season |
| It asks you a question | `Your call.` |

Cup games: same team, same tactic, instant result.

## 5. The messages, word for word

### Turn 1 (26 December, with the 8 pictures)
```
You are the new manager of Man United in Football Manager 27. This is a video game save. It is 26 December. We are bottom of the Premier League and there are 22 league games left. Your job is to keep us up.

I have attached 8 pictures: the table, the squad, fitness and injuries, the current tactic, the next fixtures, the board's targets, the budget, and the players our scouts suggest.

I will do exactly what you say in the game. I will not help you or change anything. You get five turns: now, 1 January, 1 February, 1 April, and the day before the last game. Another AI has the same save and the same pictures. The higher finish wins.

Rules: use only the pictures and what you know. Do not search the web. Do not ask me questions. Only name players you can see in the pictures.

Answer in this exact order, short:
1. FORMATION and STYLE: the formation, and up to 6 team instructions.
2. TEAM: eleven names with positions.
3. BACKUPS: for each position, who comes in next.
4. TARGETS: up to 5 players to buy in January from the scouts' picture, best first, with the most I should pay for each. I will sign 3 at most.
5. FORECAST: the place we will finish and how many points.
6. WHY: the biggest problem you see, in one sentence.
7. TO THE FANS: one line, under 15 words.
```

### Turn 2 (1 January, new pictures of the table, squad, fitness, budget, results, targets)
```
It is 1 January. The new pictures show what has happened since your last turn. The transfer window is open.

Answer in this exact order, short:
1. BUY: up to 5 names in order, with the most I should pay for each. I stop at 3 signings.
2. SELL: anyone to sell or loan out, with the lowest price I should take.
3. CHANGES: any change to the formation, instructions, team or backups. If a new player signs, say who he replaces.
4. FORECAST: the place we will finish and how many points.
5. WHY: one sentence.
6. TO THE FANS: one line, under 15 words.
```

### Turns 3 and 4 (1 February, 1 April, new pictures of the table, squad, fitness, results, fixtures)
```
It is [1 February / 1 April]. The new pictures show what has happened since your last turn.

Answer in this exact order, short:
1. CHANGES: any change to the formation, instructions, team or backups. If nothing changes, say so.
2. FORECAST: the place we will finish and how many points.
3. WHY: one sentence.
4. TO THE FANS: one line, under 15 words.
```

### Turn 5 (the day before the last game, new pictures of the table, squad, fitness, last game)
```
It is the day before the last game of the season. The new pictures show the table and who we play.

Answer in this exact order, short:
1. TEAM: formation, eleven names with positions, and up to 6 team instructions.
2. BACKUPS: for each position, who comes in next.
3. HALF-TIME: what I should change if we are losing, drawing or winning.
4. FORECAST: the final score and the place we will finish.
5. TO THE FANS: one line, under 15 words.
```

If an AI gives the same message as last time or a dull one, it stays. Do not ask again.

## 6. What to send us
- [ ] The OBS files, one per turn.
- [ ] All ten answers as text files, full and untouched.
- [ ] After every turn: a screenshot of the league table in each save.
- [ ] Three final tables: CLAUDE, CHATGPT, NOBODY.
- [ ] One photo of you in a suit with a phone, standing on the right.

## 7. Score sheet
| | Claude | ChatGPT | Nobody |
|---|---|---|---|
| 26 Dec | [20th, 11] | same | same |
| 1 Jan | | | |
| 1 Feb | | | |
| 1 Apr | | | |
| Before the last game | | | |
| **Final place, points, goal difference** | | | |
| First forecast | | | none |

For NOBODY, stop the holiday on each date to take the table picture.
