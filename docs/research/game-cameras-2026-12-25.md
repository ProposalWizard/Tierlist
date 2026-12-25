# Football game cameras: the numbers (25 Dec 2026)

One page of facts behind the match camera (`lib/star/style3d/gameCam.ts`). Read = the page was opened and read.
By eye = measured with a ruler on the store's own screenshots, about 1% either way. Worked back = calculated from
those measurements. Spent on paid scraping: nothing.

## The two phone games Harry points at

| | Ball, down the screen | You, tall | Men ahead, tall | Goal's bar, from the top | Goal, wide | Stand and boards |
|---|---|---|---|---|---|---|
| Soccer Superstar, aiming a pass (by eye) | 70% | 15.5% | 9 to 10% | 12.5% | 52% | about 20% |
| Soccer Superstar, free kick (by eye) | 67% | 23.5% | wall 10% | 19% | 51% | about 25% |
| Soccer Superstar, volley (by eye) | | 16% | 11% | 14.5% | 80% | |
| Mini Soccer Star, pass (by eye) | | 9.5% | | | | |
| **Ours, a shot from 20 m, upright phone** | 66% | 17% | 9% | 14 to 16% | 42 to 72% | 19 to 21% |

- Both put you to one side of the ball, so you never hide it or the way to goal.
- Worked back: their free kick camera is about 5 m up and 19 degrees down with a 47 degree lens; the pass camera about
  8.5 m up, 18 degrees down, 31 degree lens. The camera we had was 50 to 110 m away and 55 to 60 degrees down.
- Aim: an arrow on the grass with a dotted fan; the arrow never leaves the picture.

## Console and PC football

- EA FC 26 (read: fifauteam.com/fc-26-camera): height and zoom are sliders from 0 to 20. The usual advice is zoom under 5
  and height 10 to 17: further out shows more team-mates. "End to End" looks up the pitch from behind, as ours does.
- Rematch, a third person football game: lens 80 to 90 degrees, camera shake at 0 (read: operationsports.com,
  realsport101.com, gameranx.com settings guides).
- Rocket League: lens 90 as it ships, professionals use 110; camera 2.7 m back, 1 m up, 3 degrees down; shake off
  (read: hone.gg, games.gg settings guides).
- Television: UEFA asks for the main camera to look down on the centre spot at 12 to 15 degrees (search extract only:
  Champions League regulations 2025/26, E.2.1). A camera on wires flew at 20 m or higher at the 2010 World Cup
  (read: foxsports.com).

## Rules of the trade

- "50 Game Camera Mistakes", John Nesky, GDC (gdcvault.com/play/1020460; read as the list at gamedeveloper.com and
  skillbox.ru). The ones used here: the player's own input beats the camera; keep a landmark over every cut; lift the
  camera when something important stands right in front of you; pull back when there are many opponents; a little lag,
  with a limit; never change distance, lens and tilt separately; strong shake makes people ill; slow down softly at a
  limit.
- An upright phone needs the lens set by its height: a lens fixed at 90 degrees across becomes 160 degrees up and down
  (read: forums.unrealengine.com, camera setting for mobile in portrait). Apple's own default is 60 degrees up and down
  (read: developer.apple.com, SCNCamera).

## What we did with it

| Choice | Number | Because |
|---|---|---|
| Looking down | 22 to 32 degrees; usually 24 on a shot, 29 in a build-up | lower than this and your own man hides the ball; higher and faces and the crowd go |
| You | 10 to 19% of the height, beside the ball | the two phone games |
| Ball | 64 to 70% of the way down | room under it for a full-power pull, on every phone |
| The dribble run | 20 degrees down, you 27% of the height | the feet are the point there |
| Shake | 4 cm at most, gone in 0.16 s; none if the phone asks for less motion | every source says small or none |
