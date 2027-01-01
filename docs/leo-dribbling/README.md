# Leo's football game: dribbling, movement and shooting

Study notes for Pro Career, written 1 January 2027. Nothing in Pro Career has been changed.

## Read this first

- Leo's folder holds the **finished game, not his source files**. The code here was **rebuilt** from the compiled game. It uses his own names for things, but it is not his original text.
- If Leo can share the `Source` folder from his Unreal project, that is the exact original and beats these notes.
- Nothing from the game itself (program, models, sounds) is in this branch.

| File | What it is |
|---|---|
| `code/leo-core.mjs` | Movement, dribbling, skill moves, feet, shooting, ball physics. Runs on its own. |
| `code/beating-defenders.mjs` | How defenders fall for fakes and nutmegs |
| `code/leg-pose.mjs` | How the legs bend to reach the foot positions |

### How sure are we

`leo-core.mjs` was fed the same random stick movements as Leo's real game and compared after every step.

- **238 of 240** new test runs matched on every step: player, ball, spin and feet. That is 156,863 steps and 108 shots.
- The two misses were small drifts in the One Stick setting. The cause was not found.
- Every skill move in the table below came up in those runs.
- **Not tested against his game:** the two smaller code files, the camera, the body pose, tiredness, human error and the Full Manual setting. Those numbers were only read from the compiled code.

## Why it feels good

1. **The ball is never glued.** It is pulled towards a spot in front of you, and that spot moves out and in with your stride.
2. **Both sticks become your feet.** Hold L2 and the left stick is your left foot, the right stick is your right foot. Which way you flick is where the ball goes. How fast you flick is how hard.
3. **The ball really leaves you.** A touch knocks it away with real physics, then you run after it. That gives every touch weight.
4. **Your body follows the touch.** After a knock you swing round towards the ball, and part of the way towards goal.
5. **Feet drive the picture.** The game decides where each foot is first, then bends the legs to fit. There are no canned animations to wait for.

## Controls (default, "Two Feet")

| Input | Does |
|---|---|
| Left stick | Run |
| Right stick | Look and turn |
| R1 | Sprint |
| Hold L2 | Each stick is a foot |
| Hold R2, let go | Aim, then shoot |
| R1 + R2 | Finesse shot |
| L1 while holding R2 | Fake shot |
| Touchpad | Change camera |

Sticks have a round dead zone of **0.12**, then stretch back out to full. L2 counts from **0.35**, R2 from **0.25**. After a fake shot, R2 must drop under **0.2** before you can shoot again.

## Timing

- The game runs **120 steps a second**, whatever the screen does. The ball is stepped twice per step (240 a second).
- Order each step: sticks, turning, running, flicks, ball carry, feet, close control, shooting, then the ball.

## Movement

| | Number |
|---|---|
| Jog | 5.5 m/s |
| Sprint with the ball | 7.0 m/s |
| Sprint without the ball | 8.0 m/s |
| Half stick | 2.75 m/s |
| Speeding up, up to 4 m/s | 17 m/s² |
| Speeding up, above 4 m/s | 9 m/s² |
| Slowing down | 17 m/s² |
| Standing to 90% of jog | 0.33 s |
| Standing to 90% of sprint | 0.48 s |
| Stop from a jog | 0.33 s, 0.87 m |
| Stop from a sprint | 0.42 s, 1.41 m |
| Holding L2 above 4 m/s | loses 6 m/s every second |
| Holding L2 below 4 m/s | loses about 25% a second |
| While charging a shot | loses about 35% a second, 5.8 m/s at most |

With L2 held you glide straight ahead. You cannot start running from standing until you let go or knock the ball.

Stride gets longer with speed: each step the run cycle moves on by `speed / (0.55 + 0.115 × speed) × 1.948` radians a second.

## Turning

| Right stick pushed | Turn speed | Look up/down speed |
|---|---|---|
| 25% | 16° a second | 11° |
| 50% | 51° | 35° |
| 75% | 102° | 70° |
| 100% | 166° | 115° |

The curve is `stick^1.7`, so small pushes are gentle.

- **Running sideways** turns you by itself: about 97° a second at full stick.
- **After a touch** the body chases its new direction at 10 × the gap left, 372° a second at most, and gives up after 0.75 s.
- **When the ball comes back to you** you swing round until only a quarter of the angle away from goal is left.
- **The ball lags your turn.** It swings round you at 14 × the gap, 630° a second at most. In a full turn it trails by about 14° and is tucked in closer.

## Close control

You get the ball when it is within **1.05 m**, lower than **0.75 m** and moving less than **9 m/s** compared with you. You lose it past **1.9 m**.

Ball distance while running = `hold + swing × sin(half the stride)`

| Setting | Hold | Jogging (measured) | Sprinting (measured) |
|---|---|---|---|
| Glued | 0.55 m | 0.61 to 0.70 m | 0.65 to 0.91 m |
| **Close (default)** | 0.62 m | 0.69 to 0.84 m | 0.77 to 1.29 m |
| Loose | 0.75 m | 0.83 to 1.03 m | 0.96 to 1.83 m |

- Touches come once every full stride, always with the strong foot: **every 0.69 s jogging, every 0.53 s sprinting**.
- The ball sits 0.07 m to the strong-foot side standing, 0.10 m running, 0.15 m when charging a shot.
- It is pulled at 15 × the gap, 6.5 m/s at most, so it looks rolled rather than stuck.

## Flick touches (L2 held)

- A flick starts when the stick passes **0.25** and counts at **0.60**. The time between the two sets the power.
- Power = `4.9 − 26 × that time`, kept between **1.8 and 4.6 m/s**. Sprinting makes it 1.3 × harder. Drag-backs start at 2.2.
- The foot stays on the ball for **0.13 s** sideways, **0.10 s** on a drag-back and **0.05 s** straight ahead. Then the ball is let go with 94% of your running speed added (55% on a drag-back).

| Quick flick, standing | Ball leaves at | Ball speed | Furthest away | Back at your feet |
|---|---|---|---|---|
| Forward | 0.11 s | 4.6 m/s | 1.10 m | 0.31 s |
| Forward and side | 0.18 s | 4.6 m/s | 1.22 m | 0.45 s |
| Sideways | 0.18 s | 4.6 m/s | 0.96 m | 0.38 s |
| Drag-back | 0.16 s | 2.2 m/s | not noted | 0.26 s |

| Flick forward while | Ball speed | Furthest away | Back at your feet |
|---|---|---|---|
| Jogging | 8.8 m/s | 1.8 m | 1.6 s |
| Sprinting | 11.6 m/s | 3.9 m | 3.0 s |

Times are from first moving the stick. In the running tests no stick was pushed afterwards, so chasing the ball is quicker in real play.

**Chasing your own touch:** the game works out where you can meet the ball and runs you there at up to 6.2 m/s (7.5 with sprint). Your stick still counts for 15%. Steer hard away from the ball and it gives you full control back.

## Skill moves (L2 held)

| Move | Sticks | Time limit | What the ball does (standing) |
|---|---|---|---|
| Stepover | Roll one stick 109° over the top | none | Stays still, foot circles it |
| Elastico | Flick out then in, same stick | 0.32 s | 4.3 m/s sideways, 2.6 forward |
| La croqueta | Flick one foot inwards, then the other foot | 0.36 s | Across for 0.1 s, then 4.8 m/s forward, 1.3 sideways |
| Ronaldo chop | Hold one stick up, flick the other inwards and hold | none | Back and across for 0.17 s, then 4.7 m/s sideways, 1.4 forward |
| Rainbow | Both sticks down, then both up | 0.5 s | Rolled up the leg for 0.3 s, goes up at 6.7 m/s, peaks at 2.45 m |
| Foot past the ball | Hold one stick up | 0.15 s | Stays still, ready for a stepover or chop |

If a stick is held and then curved round, the game takes the touch back and treats it as a roll. That is what stops stepovers from kicking the ball away by mistake.

## Shooting

1. **Hold R2.** Power fills in **0.85 s**. Holding longer lifts the shot higher.
2. **Let go.** The foot hits the ball **0.07 s** later. The whole swing lasts 0.34 s.
3. **Too far away?** The player runs to the ball for up to 1.5 s, then gives up.

- Shot speed = `12 + 21 × power^1.05` m/s, so **43 to 119 km/h**. Finesse is 14% slower.
- **Left stick aims.** It is a map of the goal: the edge of the goal is about 80% stick, full stick goes wide.
- **Right stick bends the shot,** up to 14 turns a second sideways (18 on a finesse) and 5 for top or back spin.
- The game uses your aim from **8 steps (0.067 s) before you let go**, so releasing the stick does not spoil it.
- The direction you were already running is ignored until you move the stick.

| R2 held, from 20 m | Speed | Time to goal |
|---|---|---|
| 0.1 s | 51 km/h | 2.30 s |
| 0.2 s | 60 km/h | 1.58 s |
| 0.4 s | 78 km/h | 1.07 s |
| 0.6 s | 96 km/h | 0.85 s |
| 0.85 s (full) | 119 km/h | 0.67 s |

Full bend moves a 20 m shot by about **2.8 m**. To aim, the game test-flies each shot 14 times and picks the kick that lands where you pointed. By default it only allows for about half of the bend (55%); the rest is up to you.

## Ball physics

| | Number |
|---|---|
| Ball | 0.11 m radius, 0.43 kg, gravity 9.81 |
| Bounce | keeps 58% of its speed (dropped from 2 m: 0.70, 0.30, 0.17 m) |
| Grip on grass | 0.45 |
| Rolling slow-down | 0.75 + 0.012 × speed² m/s² |
| Roll from 4 m/s | stops after 3.6 s, 6.1 m |
| Roll from 8 m/s | stops after 5.1 s, 14.8 m |
| Air drag | 0.47 when slow, 0.2 when fast |
| Spin fades | 30% a second |
| Posts | bounce back 72% |
| Goal | posts 3.72 m either side of the centre, bar 2.5 m up (to the middle of each) |

## Animation

There are **no running or kicking animation files**. Each step the game sets a target for each foot, moves the foot there at a top speed, and bends the legs to fit.

| Foot is | Top speed (plus your running speed) | Where it goes |
|---|---|---|
| Running | 16 m/s | 0.12 m either side, swings up to 0.5 m, lifts up to 0.3 m |
| Planted past the ball | 20 m/s | 0.62 m in front, 0.13 m to the side |
| Rolling round the ball | 22 m/s | Circles 0.31 m from the ball, follows the stick |
| Making a running touch | 30 m/s | Comes through the ball in 0.17 s |
| Flicking | 45 m/s | 0.17 m behind the ball |
| Winding up a shot | 16 m/s | Back 0.15 to 0.65 m and up 0.12 to 0.54 m with power |
| Swinging | 60 m/s | From 0.55 m behind to 0.12 m past the ball in 0.07 s, then up to 0.87 m past |

Body (read, not tested): hips 90 cm up with a 1.8 cm bob, arms swing 18 cm opposite the legs, head turns to the ball up to 69° each way, toes lift 12° as the foot lands.

## Camera and feel (read, not tested)

- Default is first person, eyes at 1.7 m, 78° view. The view widens 1.6° for each m/s above 6 and tightens by 6% when charging a shot.
- It looks down to keep the ball in view, and towards goal when charging.
- It leans up to 5° into turns and bobs by 1 to 2 cm with your stride.
- Kicks shake the camera (0.6) and hitting the post does too (0.5). Both fade almost completely in 0.3 s.
- R2 gets stiffer as power builds: 15% up to 100%.
- Pad buzz: light for a touch (0.045 s), strong for a shot (0.13 s).

## What to bring into Pro Career first

My suggestion, best value first. Nothing here is decided or started.

1. **Ball distance that moves with the stride,** plus one touch per stride.
2. **Knock and chase:** touches that really leave your feet.
3. **Hold L2 for two feet,** with flick speed setting the power.
4. **Foot targets first, legs bent to fit,** so touches line up with the ball.
5. **Aim from just before release** and ignoring the running direction when shooting.

Phones and keyboards cannot do two-stick flicks, so those need their own simpler version.
