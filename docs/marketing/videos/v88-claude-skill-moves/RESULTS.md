# What really happened (31 Dec 2026). The script may only say what is here

The man: 77 kg, our 3D footballer's size, human-sized joint strength (round numbers), a 430 g ball that only moves when something touches it. MuJoCo physics. One "try" = about 0.6 s of movement imagined ahead, not a whole go. He copies a posed version of the move; the body and the ball are the physics' own.

| Move | Run | Tries | The touches the physics recorded |
|---|---|---|---|
| Yo-Yo | yoyo_win_128_1 | 12,800 | right rake 0.96 s, right outside push 1.86 s, 6.5 m/s at -29 deg |
| Banana Skin | banana_win_160_6 | 13,440 | hand down, right-toe jab 2.03 s, 6.5 m/s |
| Coin Toss | coin_win_160_6 | 13,440 | lands astride, left inside push 1.63 s, 4.4 m/s at -27 deg |
| Bank Shot | bank_win_288_7 | 33,696 | right 1.30 s, off the left 1.31 s, 4.2 m/s forward. Leans well back |
| Kneecap | kneecap_win_288_7 | 33,696 | scoop, left thigh/knee 1.30 s, 3.4 m/s, hip height |

- **No practice:** he falls (coin 1.47 s, banana 1.08 s, kneecap 1.13 s).
- **1,888 tries (coin_win_16_1):** does it all, then somersaults onto his head.
- **The cheating (true):** bank_win_384_1 and _2 (65,664 tries each): never bounces it, kicks it with his left foot at 7.5 m/s. coin_win_256_3: skips the push after the landing. Fixed by scoring the touches too.
- **Not proved:** nobody has done these on grass. No defender has faced them in the physics yet.

## Corrections, later the same night
- **The first Yo-Yo did NOT have backspin.** He nudged it and it rolled (spin matched rolling). Never use those runs as proof of the brake. The table line above is wrong on this.
- **Why (`body/spin.py`):** dragging the sole over the TOP of a ball can't send it away with backspin. Chopping almost straight down, about 50 to 55 degrees round behind the top, does.
- **Fixed, real (yoyo_win_192_21, 24,192 tries, fairer grass):** the ball leaves at 2.0 m/s spinning backwards (rim 2.5 m/s), and is down to 0.7 m/s 0.6 s later with nothing touching it. Outside push 1.79 s, 6.1 m/s, -23 deg. Didn't fall.
- The Leash and The Lose-Lose are posed with the same chop. Not run in the physics yet. The Loose Lace not yet either.

## The look (Harry, 31 Dec 2026)
"our physics look HORRIBLE lol, you need to perfect the skill videos first then we can fix them in ai - I don't see why we'd keep the guy looking so bad too". So: the CLEAN movement (`moves/`, filmed with `body/hero.py`) is turned into realistic footage. The physics proves a trick can work and gives the falls; it is never the look. Test: Seedance 2.6, video_edit, 720p, 30 credits for 4.3 s: it kept the footwork. "that looks way better". On screen: invented player, labelled AI. Say plainly that the final shots are animated, not the physics run.

## Second set in the physics (31 Dec, first run each, seed 31)
| Move | Tries | What the physics recorded | Fell? |
|---|---|---|---|
| Loose Lace | 21,312 | one touch: right outside 1.31 s, 5.2 m/s, -19 deg | no |
| Leash | 21,312 | chop 0.98 s (ball left, 1.25 m/s, backspin), slows to 0.4, left inside 1.44 s, 5.1 m/s, -35 deg (brushes the shin first) | no |
| Lose-Lose, right | 23,040 | chop 1.22 s, slows to 0.5, left inside 1.65 s, 4.6 m/s, -36 deg | no |
| Lose-Lose, left | 23,040 | chop 1.23 s, slows 1.5 to 0.85, left outside 1.66 s, 5.1 m/s, +33 deg | no |

He was told which exit to take. No defender in the physics, so "he reads the defender" is NOT proved.

**Harry, 31 Dec 2026: "No for now no higgsfield until we perfect the video and skills".** No credits spent on this film until he says the skills and the video are right. Order: skills, then the whole film in our own 3D, then realistic.

## First set again on the realistic grass (seeds 41 and 42). USE THESE, not the first table
| Move | Tries | Result |
|---|---|---|
| Banana Skin | 25,344 | WORKS (42: right toe 1.98 s, 6.6 m/s, no other touch, didn't fall) |
| Coin Toss | 23,040 | WORKS with one extra touch (planned: one left push. 41: left inside 1.38 s at -29 deg, then right 2.08 s, 5.3 m/s, didn't fall) |
| Bank Shot | 29,952 | The bounce is real (right 1.30, left 1.31, 3.7 to 4.2 m/s forward), then he falls over. Say so |
| Kneecap | 29,952 | FAILS both times: no knee touch. Leave it out, or use it as a failure |

## Title and thumbnail pattern (315 videos searched, 31 Dec)
Big "AI learns" videos show start v finish in one picture: b2studios "Gen 1 / Gen 771" 7.5M, Code Bullet "Gen 0 / Gen 926" 9.1M, Yosh "Day 1 / Day 10" 7.5M; football: Teo CRi "Level 1 / Level 99" 16.8M. Ours: TRY 1 (on his head) / TRY 23,040 (gone past him). Titles that add a twist in brackets: "AI Learns to Play Soccer (and breaks physics)" 9.1M. These are big channels: the shape is proof, the views are not a promise.
