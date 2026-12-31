# Matchweek simulator (ten games, one 90-minute clock)
Made 29 Dec 2026 for Mikey from a TikTok he sent ("recreate the exact video in our style, and work out how it works so we can redo it every match week"). Read this before making another.

## What Mikey gives
Only the ten scores are needed. Anything else is optional and exact if given: goal minutes, penalties, own goals, yellows, reds, subs, added time (45+2, 90+4).
Anything he does not give for a game is filled in at random (always the same for the same list) and printed as "(made up)": tell him which.
If he gives any card or sub for a game, no cards or subs are invented for that game.

## Steps
1. `python3 matchweek.py new 19 lists/mw19.txt` writes the real fixtures and dates with ?-? for the scores.
2. Put the scores in, and optional lines under a game:
```
Matchweek 19
Dates 2 - 3 JAN
Theme xmas            (optional: lights, snow, trees; leave out for the plain purple look)
Title SCORE PREDICTIONS   (optional; use RESULTS for real results)

Tottenham 1-2 Brighton
  Tottenham: goal 21, yellow 45
  Brighton: pen 57, goal 90+3, red 88, sub 69
```
   An own goal goes under the team that GETS the goal (`og 33`).
3. `bash make.sh lists/mw19.txt <work>` (work = a folder in .recordings/). It stops with a plain message if goals and score do not agree. Look at stills before sending: intro, a goal, half time, full time.

## How the video works (locked)
The block of games is centred on the screen (x 92 to 988, Mikey 29 Dec 2026: "centrally placed"). Do not move it left again.
0 s badges rush together game by game, bang, and fly to their places; clock starts at 0.5 s, 2.13 match minutes a second; half time 2 s; full time tags run down the list, losers fade, then "WHAT ARE YOUR PREDICTIONS?". About 52 s.
Spread the goals by hand so one lands about every second, never two at once and no gap over about 3 s (Mikey, 31 Dec 2026: "flow nicer"); `lists/mw19.txt` is the example. Two minutes are always left after the last added-time goal.
The graph is who is on top (green home, blue away). It is made up: it wanders, leans to the winner, builds up for 5 minutes before every goal and drops after it. Never call it real data.
A goal: net over the score, the number flips green, sparks off the card, crowd cheer. A red card: the card flashes red and shakes.
Sound: our own crowd, net, cheers and whistles from public/sfx. No music (the original has none).
Files: `matchweek.py` (list, checks, momentum, sound), `../../tally/mwsim.html` (drawing), `make.sh`, `thumb.mjs`.
