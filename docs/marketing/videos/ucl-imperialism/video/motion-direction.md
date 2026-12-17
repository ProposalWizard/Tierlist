# UCL Imperialism: motion direction (advisor note, 17 Dec 2026)

Seen, not guessed: about 90 Pazjor frames (WC grids g_01, g_05, sheets 007; Past & Present grids g_01, g_04, sheets 004, 005, 011, 014, 138) and about 110 of ours (sheet.jpg, a 30 s strip at 4:05, a 6-per-second strip at 4:05, a 3D strip at 2:53, 8 full frames, one 3D clip).
Measured: brightness and colour strength of 146 of our frames against 272 of his.
Times are video times. "f" = frames at 30 per second. "Ease out" = starts fast, slows to a stop. "Overshoot" = goes a little past, then settles.

## 1. The 11 biggest gaps

| # | Gap | Ours | His |
|---|---|---|---|
| 1 | **Nothing moves inside a shot.** Only the wheel spin and the arrow draw-on move. The steal card, both boards, the match card and the result are frozen pictures. | 4:05 to 4:09: 24 frames in a row, 3 different pictures | P&P 0:22 to 0:28: the map zooms, each candidate land lights up, a white edge pulses, all inside 6 s |
| 2 | **The cut count is fine, but cuts do not look like cuts.** Our middle value is one segment every 2.2 s (533 segments). But 5 goal cards in a row share one dark stadium, so 11 s reads as one shot. | 4:16 to 4:27 | WC 0:42 to 0:49: 7 shots in 7 s, across 4 different worlds (face, white wheel, pale map, green pitch) |
| 3 | **We are much darker.** Middle brightness 0.32 against his 0.49 to 0.62. One in three of our frames is under 0.25 (nearly black). | 4:16, 22:32, every stadium screen | WC 1:04 (yellow Colombia fills the screen) |
| 4 | **The board never comes close.** Always the whole island, badges about 40 px high. | 8:30, 12:00 | P&P 0:27 to 0:30: two lands fill the frame, flags 300 px |
| 5 | **Every land is coloured, so nothing stands out.** 36 mid-strength colours at once. | 8:30 | P&P 0:22: every land is grey, only the picked one is in colour |
| 6 | **The arrow moment is tiny.** Arrow about 60 px, on the full island, for 1.4 s. | 4:08 | WC 0:45 to 0:48: arrow fills the screen, then a close map with the arrow drawn from attacker into target |
| 7 | **The pre-match card is a dashboard.** 9 text sizes; the steal lists are about 14 px on a 720 screen and held 2 s. Nobody can read them. | 4:09, 22:45 (frame g1385) | P&P 1:24: two flags, two names, one logo. Nothing else |
| 8 | **In 3D you cannot tell who is who.** Wide shots: men about 25 px tall, no names, no ring. Red against dark maroon. The ball is 3 px. The net shot is 60% white mesh. | 2:55 to 3:00 | P&P 1:37 to 1:40: wide play, then a close shot of the scorer with number and name on his back, then a name bar "10 JAMAL MUSIALA" |
| 9 | **A goal has no celebration and no name bar.** The clip ends on the keeper on the floor. | 3:01 | P&P 9:36 "EUSÉBIO GOALS 3", 11:12 top-scorer table laid over the celebration |
| 10 | **The result and the land-take are separate, quiet pictures.** Score card, cut, a board that has already changed. You never see the land change hands. | 4:28 to 4:33 | P&P 1:10 to 1:12: the winner's colour wipes across the loser's land in 2 s |
| 11 | **Faces: his face is the screen for 1 in 4 frames.** Ours is a 240 px corner box, or a box beside a text panel. | 9:00, 22:00 | WC 0:16, 8:40, 9:20: full-screen face, no graphic |

## 2. What moves, per screen (30 fps)

**Cut rhythm.** Keep the 2.2 s middle value. Add these rules:
- Fast rounds (4:05 to 11:18): a whole game in 14 to 18 s. Wheel 2.0, arrow 1.6, card 1.6, match 6 to 8, result and take 2.4, steal 1.6.
- No two shots in a row on the same background. Never more than 3 s without something entering, leaving or changing size.
- Big games: 45 to 70 s. Final: as long as it needs.
- Every 4th game, break the pattern: skip the wheel and cut straight from a face line to the map.

**Shared moves (build these once, use everywhere).**
- *Slam in*: scale 1.35 to 1.0 in 8f, ease out with overshoot to 0.97, settle in 4f. One white flash frame at 40%.
- *Slide in*: 90 px from the side, 10f, ease out.
- *Count up*: numbers roll for 12f, then pop to 1.15 and back in 6f.
- *Shake*: 6 px, 6f, on a goal, a land take, a steal.
- *Push*: every held picture zooms from 1.00 to 1.04 while it is up. No picture is ever still.
- *Whip*: between worlds (map to stadium), a 5f blurred sideways move. Not a fade.

| Screen | What moves, when, how |
|---|---|
| **Island board** | Start close on the last land taken, pull back to the full island in 20f (ease in and out). Sea rings drift all the time. Land that belongs to nobody in this game drops to 35% colour over 8f. |
| **Wheel** | Starts already spinning (no still wheel). 36f fast, 30f slowing, the pointer ticks on each badge. On the stop: the winning slice goes white for 2f, the camera pushes to 1.6x on it in 8f, the badge slams in at 420 px, the name slides in 4f later. Total 2.4 s. |
| **Arrow** | Cut to the map already close (attacker's land about 45% of screen width). The arrow swings like a compass for 20f, slows, overshoots 8 degrees, settles in 6f. Each neighbour it passes lights up white for 3f. Then the arrow draws from badge to target in 10f, the target land flashes white twice (3f on, 3f off) and its badge grows to 1.3x. |
| **Pre-match card** | Left badge slams in from the left at 0f, right badge from the right at 4f, they stop 60 px apart with a shake, the "V" star bursts at 10f. Only the names, the lands at stake (count up) and HOME CROWD show. The steal list is a second beat: 3 rows slide in 4f apart, and only in big games. |
| **Line-up** | Shirts drop onto the pitch back to front, 2f apart, each lands with a 3f squash. The name list wipes in top to bottom. The one star man glows cyan. 4 s total. Big games only. |
| **Match / 3D** | Score bar always on. Each moment gets a 6f whip in, a 12f label ("19' NEVES · HALF-VOLLEY") that slides in bottom-left and leaves. A name tag with a small triangle follows the man on the ball. The ball gets a white glow and a short trail. Slow to 40% speed for the 10f around the strike. |
| **Goal** | The frame the ball crosses the line: a 2f flash in the scoring club's colour, shake, the score digit flips (8f, vertical roll) and pulses yellow. Then a name bar: badge, "9 OSIMHEN", his war goals count up. Hold 24f over a celebration shot of the scorer, not the keeper. |
| **Result** | Not a new card. The score bar grows from the top of the last 3D shot to centre (10f). The loser's badge goes grey and cracks (8f), "OUT" stamps on at a 6 degree tilt with a shake. 1.8 s. |
| **Land take** (new) | On the close map: the winner's colour floods the loser's land from the shared border, 16f, ease in and out, a white edge leads the flood. The loser's badge shrinks to nothing (6f), the winner's badge hops across with an arc (10f). "CLUBS LEFT" rolls down by one. Then pull back to the full island. |
| **Steal** | The player's name and rating slam in. The rating counts up. The card slides from the old badge to the new one (12f, an arc), turns to the new club's colour as it lands, shake. 1.6 s. A second steal is 1.0 s. |
| **Transfer window** | Rows deal in like cards, 3f apart. Each row: player slides left to right across to the new badge, and the row flashes. One row every 0.9 s, spoken over. |
| **YOUR CALL** | The yellow tag slams in. The two badges bounce. The countdown is a ring that drains, not a number in a box, and it ticks. The face fills the rest. At 0, a white wipe straight into kick-off. |
| **Final** | Before it: the island with every dead club's badge as a grey ghost, then 34 ghosts fade to leave two colours (30f). Slow everything by a third. No corner clutter. |
| **Winner** | The whole island floods with one colour from the champion's home land outward, 45f. Starball confetti. The badge rises at 600 px, the name slams in. Hold 3 s on Harry's face, full screen. |

## 3. Colour (keep UCL navy and the starball)

1. **Lift the floor.** Deepest colour goes from `#02041c` to `#0a1250`. Panel glass from about `#0c1668` to `#1a2fc0` at 85%. Aim: middle brightness 0.45 or more (now 0.32), and no screen under 0.30.
2. **Stadium screens** (goal cards, result, steal, top scorers): the dark overlay drops from 35% to 12%, floodlights up by half, pitch from near-black green to `#1f9d4a`.
3. **Club colours at full strength.** Now they are mixed 20 to 34% towards navy and washed out by 30%. Use them straight, plus 15% saturation. Lands not in play: 35% colour, 20% darker.
4. **Three accents with one job each.** Yellow `#ffd84a` = Harry's turn (YOUR CALL, REACT). Cyan `#19e0ff` = the attacker. Pink `#ff2bd6` = the target. White flash = a hit. Nothing else glows.
5. **Text.** Nothing under 34 px at 1920 wide. Drop the small spaced-out pale captions (`#a9c4ff`, 5 px gaps): make them white at 80%, or cut them.
6. **3D.** Grass up 25% in brightness. Shirts flat and at full strength. If the two kits are within 60 degrees of hue, swap one to its away kit (Villa against Arsenal was maroon on red). Ball pure white with a `#fff7a0` glow. Net lines at 25% see-through, 2 px.
7. **The sea** `#2f9dff` is the brightest thing we have. Show it on more of the board, not less.

## 4. What we do better. Keep it.

- **The 3D island with height.** His is a flat drawing. Ours can tilt and fly.
- **The wheel.** A starball hub, badges on the rim, a glowing pointer. His is a web tool on a white page.
- **One look for the whole film.** His jumps between a white web page, a map and EA FC.
- **Stakes he does not have:** lands at stake, the steal, the window, the wildcard, the Golden Boot. Keep them all; show each one alone, large.
- **YOUR CALL.** He only narrates. Harry bets before the result.
- **Our own matches from odd cameras** (behind the net, pitch level). He has broadcast angles only.
- **Game number and clubs left** always on screen.

## 5. Top 5, in order of value

1. **Make shots move.** Build the six shared moves and the land take. This is the "motion graphics are weak" note. It touches every screen.
2. **Close-up board.** Zoom to two lands for the arrow and the take; grey out the rest. Fixes gaps 4, 5, 6 and 10.
3. **Brightness and colour pass** (section 3, items 1 to 4). One day's work, changes every frame. This is the "colours are dull" note.
4. **Who is on the ball.** Name tag over the man, name bar on the goal, kit clash rule, bright ball, thin net. This is the "hard to tell who's playing" note.
5. **Strip the cards and break the sameness.** Match card down to badges, names and lands. No two shots in a row on one background. Full-screen face at least once a minute.

Not checked: sound. His cuts land on his voice. Ours has no final voice yet, so the beat timings above are to the picture only.
