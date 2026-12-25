# The prompt that starts the video
Harry, 25 Dec: "give me the prompt that is going to start the video (asking claude to make a prompt for a fc27 game/fm game". Same opening as Tikoco (A1, heard 0:08 to 0:34): one AI writes the prompt, both get the same words. Ours adds a fairness check by the other AI.

1. New Claude chat (not inside the Knowitball project). Paste PROMPT A (FM27) or PROMPT B (FC 27).
2. New ChatGPT chat. Paste THE FAIRNESS CHECK with Claude's prompt under it.
3. The version ChatGPT hands back is final. Save it. Paste it into Claude Code and Codex, word for word.
If Claude's prompt loses the table or the fixtures, or comes out broken, use Message 1 in FILM.md and say so on camera.

## PROMPT A: Football Manager 27
```
I'm making a YouTube video where ChatGPT and Claude each build Football Manager 27 from scratch. They both get exactly the same prompt, and I want you to write it.

They each get one hour, working alone in an empty folder, and I play the result in Chrome on a laptop. Make the prompt detailed enough that a good AI builds something that really feels like Football Manager, and that I can finish a season in.

The mission is to save Man United from relegation. I take over at Christmas with United bottom of the Premier League and 22 games left. The prompt must include:
- picking my team, formation and tactics
- a January transfer window with £60 million, where clubs and players can say no
- matches I can watch from above, with 22 moving players, commentary, a speed control and an instant result button
- choices that matter: if I do nothing United usually go down, if I manage well they usually stay up
- a board that can sack me
- news that reacts to what I do
- a clear ending that tells me if United stayed up

Rules for the prompt: free code libraries are fine, but no downloaded pictures, sounds or data. Real club names are fine. Invent every player and manager, and use no real badges or Football Manager logos. It has to open with one double-click. The AI must not ask me any questions.

Don't write anything that would suit you better than ChatGPT. Copy the table and fixtures below into the prompt exactly as they are. Give me only the finished prompt, in one block I can copy.

TABLE AT CHRISTMAS (position, club, played, won, drawn, lost, goals for, goals against, points)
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

UNITED'S 22 GAMES, IN ORDER (H = home, A = away). The first one is on Sunday 27 December 2026.
Nottingham Forest H, Sunderland H, Brighton A, Newcastle H, Aston Villa A, Liverpool H, Brentford A, Chelsea H, Brighton H, Nottingham Forest A, Arsenal H, Sunderland A, Everton H, Man City A, Hull H, Ipswich A, Crystal Palace H, Coventry A, Bournemouth A, Leeds H, Spurs A, Fulham H.
```

## PROMPT B: FC 27
```
I'm making a YouTube video where ChatGPT and Claude each build FC 27 from scratch. They both get exactly the same prompt, and I want you to write it.

They each get one hour, working alone in an empty folder, and I play the result in Chrome on a laptop. Make the prompt detailed enough that a good AI builds a 3D football game that looks and feels like FC 27 and is actually fun to play.

The prompt must include:
- 11 against 11 on a full 3D pitch in a stadium with a crowd
- keyboard controls for moving, sprinting, passing, through balls, shooting with power, tackling and switching player
- team-mates who make runs, defenders who hold a line, and keepers who dive
- goals, fouls, offsides, corners, throw-ins, penalties, half time and full time
- a TV camera, a scoreboard, a clock, replays and a goal celebration
- a menu where I pick my team, the difficulty and the match length
- a two-player mode on one keyboard

Rules for the prompt: free code libraries are fine, but no downloaded models, pictures, sounds or data. Invent every player, and use no real badges or EA logos. It has to open with one double-click. The AI must not ask me any questions.

Don't write anything that would suit you better than ChatGPT. Give me only the finished prompt, in one block I can copy.
```

## THE FAIRNESS CHECK (paste into ChatGPT, Claude's prompt underneath)
```
Claude wrote this prompt. You and Claude are both going to get it, word for word, and I'll compare the games you build. Is there anything in it that gives Claude an advantage? If there is, change only that and tell me what you changed in one or two sentences. Don't add new features. Then give me the final prompt in one block I can copy.

[PASTE CLAUDE'S PROMPT HERE]
```
