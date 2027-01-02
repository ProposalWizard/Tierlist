# Small devlog 1 (short 673): The Other Team Scores Without The Ball

First cut made 2 Jan 2027 (56 s), sent to Harry only. Not posted, not on the hub. PAUSED by Harry the same day: voice rejected (RUL-KIB-031), research first (`docs/marketing/research/viral-game-videos-2027-01-02.md`). Planned Thu 14 Jan 2027, with version 1 to play.
9:16, 56 seconds, 205 words. Plan: `../DEVLOG-SERIES.md`.

**Title changed from "My Football Game Has No Other Team".** Version 1 has red dots in it, so a player would call that title wrong. This one is true: they score, and they have never once had the ball.

## Words and pictures

| # | Voice | On screen | Filmed on |
|---|---|---|---|
| 1 | The other team just scored in my football game. They have never had the ball. | The clock screen: "9' ⚽ Chelsea score!". Fixed top line: "How is this a goal? 👇" | version 1 |
| 2 | So this is the game. You're the dot that says you. That's the keeper. That's the whole game. | The first build. A ring on YOU, a ring on GK | first build |
| 3 | You start at the bottom, and you try to win the Golden Ball. Right now, you're a circle. | Player set-up, then the circle | version 1 |
| 4 | First problem. I shoot, and the keeper just stands there and watches it go in. | Shot goes in, he does not move | first build |
| 5 | So we taught him to dive. He's a circle, so when he dives he turns into an egg. | The stretch, slowed down, twice | version 1 |
| 6 | It works, though. He's saving loads, and I'm annoyed at an egg. | Three saves, quick. "SAVED" each time | version 1 |
| 7 | Then there's the red team. They don't move. They don't pass. I've never seen one of them kick a ball. | Red dots, frozen, while the ball goes past | version 1 |
| 8 | And they still beat me. | Full time, a 0-1 | version 1 |
| 9 | Because every few minutes the game rolls a dice, and sometimes the dice says they scored. | The clock runs, lines of text, then the goal line. A small drawn dice | version 1 + drawn |
| 10 | My own team are worse. If I don't score it or set it up, we don't score. Ever. | Blue dots standing still | version 1 |
| 11 | So next, the dice goes. We're putting a real team in, and they get the ball. | Dice dropped in a bin. Then a red dot with the ball at his feet (drawn) | drawn |
| 12 | You can play this one now. Tell me what's broken, and I'll fix it in the next one. | Phone playing version 1. End card: Join the Discord, discord.gg/4kvXDZRBnh. Small: "❤️ if you've lost to a dice" | version 1 |

Say "had the ball", not "touched": a red dot can block a shot.
Line 12 only if version 1 is really out that day. If not: "Tell me what's broken in this one, and I'll fix it in the next one."

## Checked in the code of version 1 (`de8efac17`) on 2 Jan 2027
- Red dots never move: nothing in the match moves them. They can block a shot that hits them, nothing more.
- The other team's goals: about 22 rolls a match, about 1 goal a match, no goal in 39% of matches, most seen 7 (40,000 matches run with the game's own numbers).
- Your team's score only goes up when you score or a team-mate you passed to scores.
- Keeper in the first build (`89f1369ec`) is a dot with no movement; in version 1 he slides and stretches into an oval.
- Full time names your NEXT opponent, not the one you played. Left in on purpose. The one thing we repaired: the old season could never end.
- Not true, so never say: "no defenders", "the keeper can't save", any date or "this week".

## Words to post with
- **YouTube title:** The Other Team Scores Without The Ball
- **Caption:** the other team in my football game scores without ever having the ball. it's a dice. what should we fix first? Version 1, from the game's own history. https://discord.gg/4kvXDZRBnh
- **Hashtags:** #indiegame #gamedev #footballgame #devlog
- **Pinned comment:** What's the worst thing in version 1? The best answer gets fixed in the next video. https://discord.gg/4kvXDZRBnh

## Six shorts from it (15 to 25 seconds, one thing each)

| Short | Voice | Top line on screen | Caption question |
|---|---|---|---|
| 1. The egg | We taught the keeper in my football game to dive. He's a circle. So now, when he dives, he turns into an egg. And the egg's really good. I've had six shots and the egg's had five of them. Should we give him arms, or leave him? | Egg or arms? 👇 | keep the egg? |
| 2. He just stands there | This is the keeper in my football game. I shoot. He watches. I shoot again. He watches that as well. He's basically got the best seat in the ground. What should we teach him first? | What's he missing? 👇 | what does a keeper need first? |
| 3. Beaten by a dice | I just lost one nil, and the other team never had the ball. Nobody passed. Nobody shot. The game rolled a dice, and the dice said they scored. That's it, that's the goal. What's the worst way you've lost a game? | Is this a goal? 👇 | worst way you've lost? |
| 4. My team-mates do nothing | I've got team-mates in my football game. The blue ones. If I don't score it or set it up, we don't score. Ever. They've never moved. They still get the three points. Who does this remind you of? | Name a player 👇 | who does this remind you of? |
| 5. You are a circle | In my football game you start at sixteen and try to win the Golden Ball. You pick your name, your country, your club. And then you get to see yourself. You're a circle. It says you on it, so you know. What should we draw first, a face or legs? | Face or legs first? 👇 | face or legs? |
| 6. Full time lies | I just played Sunderland in my football game. Full time comes up, and it says I played Newcastle. I've never met Newcastle. They're next week. So the game's told me the score of a match I haven't played yet. What would you break next? | Who did I play? 👇 | what should we break next? |

Short 6: SEEN in version 1. Full time uses the next match's team, and your goals are always printed first, so an away win can read like a defeat. Say the two clubs that are in the take.
Short 1's "six shots, five" must match the take: count it, then say that number. Short 2 is filmed on the first build. Every caption ends with https://discord.gg/4kvXDZRBnh and the same hashtags; every end card is "Join the Discord".
Short 4: a viewer may name a real player. We never do.

## How the cut is made (`build/`)
1. Film copies of the two old builds: version 1 from `scripts/marketing/old-builds/v1/` with a small window handle added (`window.__m`: scene, ball, phase, view, score, minute), and the first build `89f1369ec` bundled the same way.
2. `rec.cjs` films them picture by picture with the clock frozen (`loss`, `v0`, `setup`, `save <week> <chance> <name>`). **Freeze the clock** (`pauseAt`), or the game runs five times too fast.
3. The match is real: week 6 v Chelsea. They score on 9 minutes, we miss every shot, 0-1 at 90.
4. `lines.txt` read by Harry's voice clone (RUL-KIB-023), word times from a transcript, then `cut.py <work folder>`.
5. Drawn, not the game: the dice, the bin, the red team passing ("Next").
Line 7 was changed: the game's own text says "Chelsea have a shot", so "they've never had a shot" would be called out.
