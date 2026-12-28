# Football lessons for our match (28 Dec 2026)

Harry asked for the FIFA Training Centre as a way to learn more football. Ten public articles were read by an agent
and put in our own words. No text, picture, video or number table was copied. FIFA's terms do not allow commercial use of
its content, so numbers below are for understanding only: tune from our own measurements, never by typing these in.
Status: ideas. Nothing here is built. Compare with what the match already does before changing anything.

## Runs and passes
- The runner waits, watches the passer, and goes just before the pass. Too early is offside, too late misses it. [A, E]
- Best run into the box: start deep between full-back and centre-back, arrive in stride, out of their sight. [F]
- If a centre-back follows that run, the middle opens. If a midfielder follows, the space in front of the defence opens. [F]
- A wide man running at the full-back pins him, so the gap inside him opens. [F]
- A striker drops short, pulls a centre-back out, then spins into the space left behind. [A, G]
- Against a deep line, runs go at an angle or sideways to drag markers and open a lane. [A]
- The carrier delays until a defender commits, then releases the free man. [E]
- Eyes can hide a pass: look one way, play the other. [A]

## Losing it, goal kicks
- After losing the ball the nearest few press together; if the first press fails the next one goes. [H]
- Goal kick: play to one side, draw the press, then switch to the open side. [B]

## Corners
- Zonal defenders guard a space and attack the ball; man-markers follow a runner. Most teams mix them. [C]
- A runner arriving between two standing zonal men has the jump on them. [C]
- On a short corner, the near-post man and the edge man go out to it. [C]

## Penalties
- Two ways: a slower angled run, opening the body late to read the keeper; or a straighter run and power. [D]
- Good takers do not repeat the same kick. [D]

## Keepers
- Feet planted and hands low before the strike. A keeper caught moving saves clearly fewer. [I]
- Very close in, he spreads himself before the strike instead of diving. [J]
- He steps out when the attacker's first touch is loose. [J]
- He reads hips and shoulders: closed means near post, open means far post. [I]
- After a save or a block he keeps going for the second one. [J]

## Sources (fifatrainingcentre.com/en/game/...)
- A game-insights/balls-in-behind-the-defence · B game-insights/building-from-goal-kicks
- C game-analysis/set-plays/corners/defending-corners-zonal-or-player-to-player
- D game-analysis/set-plays/set-play-routines/messi-penalties-at-the-fifa-world-cup-2022-seven-steps-to-immortality
- E individual-qualities/world-class-skills/jude-bellingham-running-with-pace-and-purpose
- F tournaments/fu17wc/2025/inner-channel-runs-the-best-attacking-run-in-football
- G, H, I, J tournaments/fcwc/2025/team-analyses/ (harry-kane..., fc-salzburg..., goalkeeping-near-post..., goalkeeping-making-close-range-saves)

Not covered well: crosses and cutbacks.

## What our match does today (read from the code, 28 Dec; not played)
20 behaviours checked: 3 yes, 8 partly, 9 no. In a normal chance only the keeper moves before you kick.

- **Already there:** keeper set before the shot and worse when caught moving; he goes for the second save; penalty keepers remember your last five.
- **Picture only, with the movement builder:** the waiting runner's ready pose; the keeper's close-range spread save.
- **Changes the match, waits for Harry's yes, one at a time with numbers before and after:**
  1. Corner defenders attack the ball or go with their man once it is in the air (start spots stay as drawn). M
  2. Keeper comes out on a heavy first touch in every one on one (the code exists in Live chances). M
  3. Defenders follow runners after the kick. L, will make chances harder.
- Leave alone: drawn start spots (the drawings decide), one man per side to a loose ball (Harry, 27 Sep), no offside flags in build-ups (Mikey, 26 Oct).
