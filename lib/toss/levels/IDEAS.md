# New kinds of level (Harry, 2 Jan 2027)
"could have timed levels that are stars based on time - there's loads of stuff we can take from mario platformers - could have races against npcs - could add new mechanics as u go on, could add in random 1 off stuff like being able to turn around"

Rules that stay: three stars possible in one go · the star is a big thing in the air you fly through · the ball lands where physics takes it · no menus between levels · the last shot of a place is the "no way" shot.

| Kind | What you do | Stars |
|---|---|---|
| Beat the clock | A few targets, as many kicks as you like, one clock | The gold stars fade one by one as time runs: what is left when you finish is yours |
| Race | A rival beside you with their own ball, same course, real physics (their kicks are fixed, so it is fair every time) | Win · win by a kick · win without a miss |
| Turn around | The way ahead is a trick. Swipe the view round: the target is behind you | As usual |
| Coin trail | Small coins show a mad line; collect all in one kick and a star appears | The trail is the third star |
| Switch | Hit the big button: walls and platforms swap for a few seconds, then swap back (it ticks) | As usual |
| Pipe | In one pipe, out of another | As usual |
| Ghost | Your own best kick flies beside you | None, for fun |
| Boss | The last one of a big place: something moves and has to be hit three times | One a hit |

One new trick a place, taught by a level you cannot fail, then mixed with the old ones. One-offs (turn around, the lights go out, a giant ball, upside down on the Moon) appear once and are not explained.

Order to build: clock, turn around, race, switch, coin trail, pipe, boss.

## Depth (Harry, 2 Jan 2027)
"having deeper settings is good btw, like the playground was too one dimensional". Every level looks out into a deep scene: something near, the target in the middle, and a long way behind it. Never square on to a flat wall, and a place is seen from several sides, not one.

Built so far: clock (p16 Before the Bell), turn around (p15 Behind You), race (s13 Home for Tea; the first try, t11 The Ball Boy in the Stadium, has gone).

## The race, second try (Harry, 2 Jan 2027)
"you could be way more creative than that, and maybe stadium isn't the best idea for it, but just like 2 hoops and then a ball. Maybe you can add like a dribbling function."

Built as **Home for Tea** (`s13`, `lib/toss/dash/`), in the Street at golden dusk.

**The story.** The street lamps come on, so it is home time. You and Deano from next door, a ball each: round the skip at the far end and home. Out you run into the sunset; at the skip you turn, the lamps come on one by one, and your own bedroom window is lit at the end of the road, all the way back.

**One thumb.** Slide left and right: the ball goes where the thumb goes, and you run after it (a mouse or the arrow keys do the same). Where a shortcut opens everything slows down, and the same thumb pulls back and lets go: the game's own kick, still running. Do nothing and you simply go the long way.

| Where | On the way out | On the way home |
|---|---|---|
| Crossroads | Off you go, side by side | The bus goes by. **Last kick: over the wall, in at your window** |
| By the shop | Two wheelie bins, a deep puddle, the cat | Oranges rolling out of a dropped bag |
| Middle | A van turning round, right across the road. **Kick 1: over it (or under it)**, or squeeze past its nose | The van has gone |
| The two parked cars | In and out between them | **Kick 2: off the roof of the covered car**, over the whole mess |
| The skip | Deano has turned already. He stands in the road, legs apart: come on then | Round the skip, lamps on |

**Nothing stops you.** Bins fall over, the cat jumps, oranges roll: the ball gets away for half a second and you fetch it. Every shortcut saves one to two seconds; every mess costs about one.

**The three stars are things in the street.** One hangs at your window (get home). One hangs at Deano's: whoever is home first takes it. One is between Deano's legs: nutmeg him, and he sits down.

**Fair.** The same run every time: fixed steps, no chance. Deano follows rules, he is not recorded: he runs at one speed, waits at the same place, and loses time only when you nutmeg him. The ball is always the game's own ball in the game's own physics; a foot only pushes it.

About 30 seconds.

## Gold stars in the air
Only where the place itself has no two good tricks to ask for (`hang.ts` IN_THE_AIR). Everywhere else the stars are things you do.
