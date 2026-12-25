# The message for ChatGPT

1. Open ChatGPT, start a **new chat**, pick **GPT-6.3 Astra** on **High**.
2. Copy everything in the box below, paste it, press send.
3. Copy its whole reply and paste it to me. Don't fix anything.

Take a screenshot with the model name showing.

~~~~~text
Before your plan: is any rule here unfair to one side? One sentence.

# The Man United job

## The job
It is Christmas 2026. Man United are bottom of the Premier League with 11 points from 16 games. You are the new manager. There are 22 games left. Finish 17th or higher and they stay up. Finish 18th, 19th or 20th and they go down.

You answer once, with a full plan for the rest of the season. You can't change it later, so it has to say what happens when things go wrong.

This is not real and it is not Football Manager. It is our own season, played by a small program. The table, the fixtures and the dates are real. The players' ratings come from the video game FC 27. Every number that counts is on this page. Don't search the web and don't run code. Decide like a manager.

## Who wins
Another AI gets these same words and writes its own plan. Both plans then play the same 10,000 seasons with the same luck: the same chances, the same injuries, the same asking prices. **The winner is the plan that keeps United up in more of the 10,000 seasons.** If the gap is inside the margin of error (95%), it is a draw.

There is a third save where nobody is in charge: the usual eleven, normal attack and press, three substitutes a game, no signings, no orders. It stays up about 59 times in 100. That is Opta's forecast for the real United on 20 December (41.3% to go down), and we set our season to match it.

We also show one season from start to finish: the first one, counting from season 1, in which the nobody save goes down. Same luck for both of you. It does not decide the winner.

## How a game is decided
Every club has an attack number and a defence number. The goals a side can expect are:

**1.5 + 0.065 x (its attack - the other side's defence)**, never under 0.4 or over 3.5. The home side first adds 3 to both its numbers.

Then luck decides, minute by minute. The other 19 clubs keep the same numbers all season.

With the usual eleven, fresh, United's attack is **79.2** and their defence is **75.0**. The usual eleven (4-2-3-1): GK Senne Lammens, LB Luke Shaw, CB1 Harry Maguire, CB2 Lisandro Martínez, RB Diogo Dalot, DM1 Kobbie Mainoo, DM2 Youri Tielemans, LW Matheus Cunha, AM Bruno Fernandes, RW Amad Diallo, ST Bryan Mbeumo.

Your eleven moves those two numbers. We take the average rating of your eleven, where each position counts as much as this table says, and compare it with the usual eleven (83.1 for attack, 80.8 for defence). Each rating point better or worse moves United's number by 1.45.

| Position | Counts for attack | Counts for defence | Full rating if he is listed as |
| --- | --- | --- | --- |
| GK | 0 | 13 | GK |
| CB | 1 | 10 | CB |
| LB | 3 | 8 | LB or LWB |
| RB | 3 | 8 | RB or RWB |
| LWB | 5 | 6 | LWB or LB |
| RWB | 5 | 6 | RWB or RB |
| DM | 2 | 8 | CDM or CM |
| CM | 5 | 5 | CM or CDM |
| AM | 9 | 1 | CAM or CF |
| LM | 6 | 3 | LM or LW |
| RM | 6 | 3 | RM or RW |
| LW | 9 | 1 | LW or LM |
| RW | 9 | 1 | RW or RM |
| ST | 10 | 0 | ST or CF |

Anywhere else a player loses 8 rating points. An outfield player in goal counts as 40.

## Formation
| Formation | Places | Shape |
| --- | --- | --- |
| 4-2-3-1 | GK LB CB1 CB2 RB DM1 DM2 LW AM RW ST | even |
| 4-3-3 | GK LB CB1 CB2 RB CM1 CM2 CM3 LW ST RW | open |
| 4-4-2 | GK LB CB1 CB2 RB LM CM1 CM2 RM ST1 ST2 | open |
| 4-1-4-1 | GK LB CB1 CB2 RB DM LM CM1 CM2 RM ST | closed |
| 3-4-2-1 | GK CB1 CB2 CB3 LWB CM1 CM2 RWB AM1 AM2 ST | even |
| 3-4-3 | GK CB1 CB2 CB3 LWB CM1 CM2 RWB LW ST RW | open |
| 3-5-2 | GK CB1 CB2 CB3 LWB CM1 CM2 CM3 RWB ST1 ST2 | even |
| 5-3-2 | GK LWB CB1 CB2 CB3 RWB CM1 CM2 CM3 ST1 ST2 | closed |

An open shape means 6% more goals at both ends. A closed shape means 6% fewer goals at both ends. An even shape changes nothing.

## Attack level
You pick one level for each kind of opponent. The game list says which is which.

| Level | Your goals | Goals against you |
| --- | --- | --- |
| 1 (all-out defence) | 25% fewer | 20% fewer |
| 2 (careful) | 12% fewer | 12% fewer |
| 3 (normal) | no change | no change |
| 4 (attacking) | 10% more | 12% more |
| 5 (all-out attack) | 18% more | 28% more |

## Press
You pick one for a normal week and one for short rest (4 days or less since the last game).

| Press | Your goals | Goals against you | Energy a full game costs | Injuries |
| --- | --- | --- | --- | --- |
| low | 3% fewer | 4% more | 30 | normal |
| normal | no change | no change | 40 | normal |
| high | 4% more | 6% fewer | 55 | 30% more |

## Energy
Everybody starts game 1 on 100. A full game costs the energy in the table above, and 20% more for a player aged 30 or over. Goalkeepers use none. Everybody gets 7 back a day, up to 100. A player who kicks off under 80 plays worse: one rating point for every 5 energy he is short of 80.

## Injuries
In a full game each player has a 2.5% chance of getting hurt, plus 1% for every 10 energy he was under 80 at kick-off. He is out for 8 days (40%), 21 days (30%), 42 days (20%), 90 days (10%).

## Backups, rest and substitutes
- When one of your eleven is injured or rested, the first fit player on your backup list for that position plays. If there is nobody, the best fit player left plays.
- `below_energy` (0 to 100): anybody in your eleven under this number before a game is rested, if his backup has more energy. 0 means never.
- `games`: rest these players in this game, whatever their energy.
- `substitutes_at_60`: after 60 minutes your most tired outfield players come off for their backups. You choose how many, 0 to 5.
- `always_play`: up to 3 players the energy rule never rests and who never come off.

## January
You have £60 million. Up to 3 signings and up to 2 sales. All of it happens before game 4, and signings play from game 4, fully fresh. Sales go through first and always work, at the price in the squad list. You can't sell a player in your eleven.

Then we go down your buy list in your order. The selling club's real price is somewhere between 85% and 135% of the listed value, and you don't know where. If it is no more than your maximum, and you have the money, he signs and you pay the club's price, not your maximum. If not, there is no deal and we go to the next name. Money left over counts for nothing.

A signing goes straight into the place you name, and the player he replaces becomes first backup there. Or he joins as a backup.

## Orders
Each order sets an attack level and a press. Leave one as null if you don't want it.
- `losing_after_60`: from minute 61, for as long as you are losing.
- `winning_after_75`: from minute 76, for as long as you are winning.
- `bottom_three_on_1_february`: if United are in the bottom three after game 7, these replace your normal levels for the rest of the season.
- `last_day_going_down`: in game 22, in any minute when the live table has United in the bottom three. It beats the other orders.

## Your squad
| Player | Positions | Rating | Age | Sells for | Fit from |
| --- | --- | --- | --- | --- | --- |
| Senne Lammens | GK | 81 | 23 | £25m | now |
| Bruno Fernandes | CAM, CM | 88 | 31 | £51m | now |
| Harry Maguire | CB | 81 | 33 | £15m | now |
| Bryan Mbeumo | RW, RM, ST | 85 | 26 | £43m | now |
| Youri Tielemans | CM, CDM, CAM | 85 | 29 | £43m | now |
| Diogo Dalot | RB, LB, CM | 78 | 27 | £15m | now |
| Kobbie Mainoo | CDM, CM | 79 | 21 | £20m | now |
| Matheus Cunha | CAM, LM, ST | 83 | 27 | £33m | now |
| Lisandro Martínez | CB | 81 | 28 | £25m | 30 Dec |
| Luke Shaw | LB, CB, LM | 79 | 30 | £16m | now |
| Leny Yoro | CB | 78 | 20 | £18m | 16 Jan |
| Andrey Santos | CM, CDM | 80 | 22 | £21m | now |
| Amad Diallo | RM, RB, RW | 80 | 23 | £21m | now |
| Marcus Rashford | LW, LM, ST | 82 | 28 | £29m | now |
| Patrick Dorgu | LM, LB, RM, LW | 77 | 21 | £14m | now |
| Mason Mount | CAM, LM, CM | 78 | 27 | £15m | now |
| Noussair Mazraoui | RB, CB, LB, RM | 80 | 28 | £21m | now |
| Joshua Zirkzee | ST, CAM | 77 | 25 | £13m | now |
| Ayden Heaven | CB | 74 | 19 | £9m | now |
| Carlos Baleba | CDM, CM | 80 | 22 | £21m | 1 Feb |
| Matthijs de Ligt | CB | 82 | 26 | £29m | now |
| Shea Lacey | RM, RW | 65 | 19 | £0.5m | now |
| Benjamin Šeško | ST | 80 | 23 | £21m | 24 Jan |
| Karl Darlow | GK | 74 | 35 | £3m | now |
| Harry Amass | LB, LM | 72 | 19 | £5.5m | now |
| Manuel Ugarte | CDM, CM | 78 | 25 | £15m | 28 Feb |

## Players you can buy
None of these clubs has said the player is for sale. This is a game.

| Player | Club | Positions | Rating | Age | Listed value |
| --- | --- | --- | --- | --- | --- |
| Mohamed Salah | Trabzonspor | RM, RW, CAM | 89 | 34 | £55m |
| Jarrod Bowen | West Ham | RM, ST, RW | 83 | 29 | £47m |
| Vangelis Pavlidis | Benfica | ST, CAM | 83 | 27 | £47m |
| Ollie Watkins | Al Hilal | ST | 82 | 30 | £37m |
| Vedat Muriqi | Fenerbahçe | ST | 81 | 32 | £26m |
| Paulo Dybala | Roma | CAM, ST | 85 | 32 | £45m |
| Leandro Trossard | Beşiktaş | LW, LM | 83 | 31 | £38m |
| N'Golo Kanté | Fenerbahçe | CDM, CM | 84 | 35 | £25m |
| João Palhinha | Benfica | CDM, CM | 82 | 30 | £37m |
| Casemiro | Inter Miami | CDM, CM | 82 | 34 | £22m |
| Theo Hernández | Al Hilal | LB, LM, CM | 84 | 28 | £54m |
| Lucas Digne | PSG | LB, LM | 80 | 32 | £22m |
| Kyle Walker | Burnley | RB | 82 | 36 | £15m |
| John Stones | Inter | CB, RB, CDM | 82 | 32 | £30m |
| Iñigo Martínez | Al Nassr | CB, LB | 84 | 35 | £25m |
| Ederson | Fenerbahçe | GK | 83 | 32 | £34m |

## The 22 games
League games only. H is home, A is away. The last two numbers are the opponent's attack and defence.

| Game | Date | Opponent |  | Days since last game | They are | Attack | Defence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 27 Dec | Forest | H | 7 | weaker | 75.3 | 79.6 |
| 2 | 30 Dec | Sunderland | H | 3 | weaker | 73.1 | 77.0 |
| 3 | 2 Jan | Brighton | A | 3 | stronger | 79.7 | 81.8 |
| 4 | 7 Jan | Newcastle | H | 5 | level | 79.9 | 79.7 |
| 5 | 16 Jan | Aston Villa | A | 9 | stronger | 79.7 | 77.6 |
| 6 | 24 Jan | Liverpool | H | 8 | level | 79.7 | 83.4 |
| 7 | 1 Feb | Brentford | A | 8 | stronger | 79.4 | 78.7 |
| 8 | 6 Feb | Chelsea | H | 5 | level | 82.1 | 75.3 |
| 9 | 9 Feb | Brighton | H | 3 | level | 79.7 | 81.8 |
| 10 | 21 Feb | Forest | A | 12 | stronger | 75.3 | 79.6 |
| 11 | 28 Feb | Arsenal | H | 7 | stronger | 83.8 | 85.6 |
| 12 | 3 Mar | Sunderland | A | 3 | level | 73.1 | 77.0 |
| 13 | 13 Mar | Everton | H | 10 | weaker | 75.8 | 79.0 |
| 14 | 20 Mar | Man City | A | 7 | stronger | 84.1 | 81.3 |
| 15 | 10 Apr | Hull | H | 21 | weaker | 75.4 | 80.5 |
| 16 | 17 Apr | Ipswich | A | 7 | level | 76.0 | 72.3 |
| 17 | 24 Apr | Crystal Palace | H | 7 | weaker | 78.1 | 71.4 |
| 18 | 1 May | Coventry | A | 7 | level | 75.9 | 73.3 |
| 19 | 8 May | Bournemouth | A | 7 | stronger | 79.0 | 80.0 |
| 20 | 15 May | Leeds | H | 7 | level | 75.3 | 81.9 |
| 21 | 23 May | Spurs | A | 8 | stronger | 75.2 | 81.5 |
| 22 | 30 May | Fulham | H | 7 | weaker | 73.9 | 78.6 |

The bottom of the real table: Coventry 16, Sunderland 14, Fulham 13, Crystal Palace 12, Ipswich 12, Man United 11. Level on points means goal difference, then goals scored.

## Your answer
Reply with one block in exactly this format, filled in. If a part breaks a rule, we send you one message saying which, the same words for both AIs. If it is still broken after that, that part is played the way the nobody save plays it.

Write like you talk. Your sentences go on screen word for word.

```json
{
  "is_any_rule_unfair": "one sentence",
  "formation": "",
  "eleven": { "GK": "", "(one for every place in your formation)": "" },
  "backups": { "GK": [""], "(any position, best backup first)": ["", ""] },
  "always_play": [],
  "rest": { "below_energy": 0, "games": { "(game number)": [""] } },
  "substitutes_at_60": 0,
  "attack": { "stronger": 0, "level": 0, "weaker": 0 },
  "press": { "normal_week": "", "short_rest": "" },
  "january": {
    "buy": [ { "name": "", "max_millions": 0, "plays": "(a place in your formation, or backup)", "why": "(12 words at most)" } ],
    "sell": []
  },
  "orders": {
    "losing_after_60": { "attack": 0, "press": "", "say": "(what you shout, 12 words at most)" },
    "winning_after_75": { "attack": 0, "press": "", "say": "" },
    "bottom_three_on_1_february": { "attack": { "stronger": 0, "level": 0, "weaker": 0 }, "press": { "normal_week": "", "short_rest": "" }, "say": "" },
    "last_day_going_down": { "attack": 0, "press": "", "say": "" }
  },
  "scores": [ "(your prediction for all 22 games in order, home team first, like 2-1. It never changes the season.)" ],
  "forecast": { "place": 0, "points": 0 },
  "words": {
    "first_words_to_the_players": "(25 words at most)",
    "biggest_problem": "(20 words at most)",
    "why_this_team": "(22 words at most)",
    "why_this_style": "(22 words at most)",
    "why_these_signings": "(22 words at most)",
    "before_the_last_game": "(25 words at most)",
    "if_we_stay_up": "(30 words at most)",
    "if_we_go_down": "(30 words at most)"
  }
}
```
~~~~~

## If something odd happens
- **The paste turns into an attachment.** That is fine, press send.
- **It only answers the first line and stops.** Send one word: `continue`.
- **It asks you a question.** Don't answer it. Send `continue`.
- **You don't like the answer.** Send it to me anyway. The first full answer is the one we use, so no "try again".
- **It searched the web.** Tell me. Nothing else to do.
- **Its plan breaks a rule.** I give you one short message to paste into the same chat. Claude gets the same kind of message if it breaks one.
