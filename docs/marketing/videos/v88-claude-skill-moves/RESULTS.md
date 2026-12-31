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
