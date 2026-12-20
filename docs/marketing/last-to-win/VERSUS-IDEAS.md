# Versus (knockout bracket) ideas - template versus.py (Harry, 14 Dec 2026)

Format (from the Facebook reel Harry sent): 16 teams in a bracket, one tie at a time in the ring, the FIRST one out goes through,
winners climb the bracket, the champion lifts the trophy. 55-60 s. Our own drawing, physics and sound.

## Engagement bait built into every one
1. Start: full bracket + "PICK YOUR WINNER NOW" over a 2-1 countdown (people commit before they watch).
2. Before the final: "LOCK IN YOUR PREDICTION - COMMENT IT NOW" (a pause right before the payoff, so they comment mid-video).
3. Champion card: "DID YOU CALL IT? COMMENT" (people who called it brag, people who didn't argue).
4. Caption: "Pick your winner BEFORE it starts and comment it" + a question about the result.
5. Per platform (NAMING.md: "- FB"/"- IG"...): the follower/commenter versions use that platform's own people.
Note from our research: Meta shows posts less that tell people exactly what to type ("comment YES"); these ask a real question.

## The ideas (one video each)
| # | Idea | Teams | Bait angle |
|---|---|---|---|
| 1 | **Who wins the Champions League?** (made, for Harry to validate) | 16 UCL clubs, Liverpool v Man United in R16 | your club's path, derby in round 1 |
| 2 | Who wins World Cup 2030? | 16 favourite nations | national pride, every country comments |
| 3 | Who wins Euro 2028? | 16 European nations | "is it coming home" |
| 4 | If the Premier League was a knockout | 16 PL clubs | PL fans argue the bracket |
| 5 | Who wins the FA Cup? | PL giants + Wrexham, Leicester, Sunderland... | giant-killing hope |
| 6 | The ultimate club cup: the world's 16 best (Opta) | Opta top 16 | "best team in the world" debate |
| 7 | Derby Cup: every round-1 tie is a derby | Arsenal-Spurs, United-City, Real-Barça, Inter-Milan, Celtic-Rangers, Boca-River, Gala-Fener, Liverpool-Everton | every fanbase in one video |
| 8 | Greatest team ever | 16 iconic sides (Barça 08/09, Milan 88/89, United 98/99, Arsenal 03/04, City 17/18, Real 16/17, Bayern 19/20...) | all-time debate (badge + season label) |
| 9 | Best Premier League team ever | 16 PL champion seasons | invincibles vs centurions vs treble |
| 10 | Saudi Pro League vs Europe | 8 Saudi clubs v 8 European giants | "can Saudi beat Europe?" |
| 11 | Ballon d'Or Legends Cup | 16 Ballon d'Or winners (faces, checked) | GOAT debate |
| 12 | Best player in the world right now | 16 stars (faces) | current debate |
| 13 | **Our Facebook followers cup** | 16 followers (from Harry's screenshots) | "comment to be in the next one", winner shout-out |
| 14 | **Your club cup** | the 16 clubs most commented on #1 | "comment your club to get it in" |
| 15 | If the Super League happened | 16 founding/giant clubs | the Super League row, every fan has a view |

## Versus MATCH (Harry, 19 Dec 2026: "an arsenal vs united versus variant ... with a results version" -> "Ring plays the match")
`versus_match.py --cfg versus/arsenal-v-united-match.json` (074). Two badges in the ring, 30 s of play = 90', every escape is
a goal, then a kick-off; half-time card; full-time result card ("WHAT'S YOUR SCORE? COMMENT IT").
- The gap must be wider than a badge: below about 33 deg (BR 110) nobody can ever score (measured: 0 goals in 60 games at 16-28).
  Gap 40 gives 0-5 goals, mostly 1-3 (measured over 60 seeds), so it reads like a real score.
- `--scan` lists seeds that make a good game (3-5 goals, both score, none before 6', one after 75'); `want` in the config
  can force home / away / draw. 074 uses seed 11: United 8', 41', Arsenal 80', 84' = 2-2.
- v2 (Harry 20 Dec: "make it more football looking, have a net for the goal, faster paced, have a better scoreboard"):
  floodlit pitch (grass stripes, chalk lines, crowd), the ring is the centre circle, a goal (posts + net bag) in the gap
  that rotates with it; the ball flies into the net, the net bulges, play stops, GOAL! banner (moves below the ring when
  the goal is at the top), screen shake; TV score bug (team tabs, crests, 3-letter codes `code`, live clock, goal
  minutes); play at 1.3x (`SPD`), 35.7 s total. Seed 22: ARS 11', MUN 44' 52', ARS 62' 83' = 3-2.
- v3 (Harry 20 Dec: "the ring needs to be bigger, the goal more 3d / less deep. The sounds are soooo AI, generate completely new
  noises and make the scoreboard look like a real scoreboard"): ring radius 400 on screen (was 330); the goal is a frame standing
  on the line (posts up the screen, crossbar, roof/back/side nets, back bar), depth `GOALD` 1.25 badge radii, the ball stops
  `NETD` 0.45 radii past the line; broadcast score bug (dark clock box running mm:ss then HT/FT, team blocks with crest and code,
  white score box, gloss, shadow). Sounds: Higgsfield `mirelo_text_to_audio` (8 credits, 20 Dec) -> `.recordings/last-to-win/sfx-match/`
  crowd bed, goal roar, ball thud, net. Its whistles measured 230-750 Hz (not whistles), so the whistle is synthesised as a pea
  whistle (3.1 kHz, 41/47 Hz warble, breath noise). No bells or notes.
- v4 (Harry 20 Dec: "the goal should be smaller along with the circles, use everything you know about retention ... the timer
  should be more visible, and I don't like the background of the scoreboard, close though"): badges BR 82 (was 110), gap 33 deg
  (goal frame narrower, GOALD 1.05, posts 0.3 of the mouth); retention: no countdown (play from 0.4 s), "PREDICT THE SCORE"
  held over the first 2.6 s of play, play 1.45x, goal stop 1.25 s, HT 1.0 s, FT 4.2 s -> 30 s total; seed chosen for an opener
  before 20' and a winner after 80' (`first_by`, `last_after`): seed 140 = ARS 13', MUN 31', ARS 38', MUN 60', ARS 81' (3-2);
  "OFF THE POST!" pop + crowd ooh on a real near miss (post hit not followed by a goal within 0.6 s); a match-progress line under
  the score bug, the clock box bigger (50 px) and red from 85'; score bug on a deep navy plate with a thin white frame, solid
  team colours, no gloss. Ooh = Higgsfield mirelo (1 credit).

### Versus MATCH v5 (074, 20 Dec 2026)
Harry on v4: "timer on the actual pitch, hits not satisfying, too easy to go in, balls just smaller than the gap, cover sucks".
- Clock is now big mm:ss on the grass inside the ring (red after 85'); the scoreboard has no clock box.
- Every wall hit: white flash, ripple and chalk sparks, shake on hard hits, louder thud.
- Gap 26 deg, badge 82: the gap is only 9 px wider than a ball. 60 games: 0 goals 33, 1 goal 18, 2 goals 8, 3 goals 1.
- Seed 14: MUN 18', ARS 90' (1-1), several posts. FT pill "LAST-MINUTE EQUALISER!".
- Cover: the frame just before the 90' goal, scoring ball ringed in yellow, "90TH MINUTE... IN OR OUT?".
