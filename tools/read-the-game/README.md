# Read the Game: where its questions and pictures come from

Five rounds a day, five different kinds out of 17, at least three from real matches. Which day gets which: `lib/readTheGame/kinds.ts`.

## What is real, and what is ours

| Kinds | Real | Ours |
|---|---|---|
| The pass, The keeper, Lights out, What next? | where all 22 men and the ball were, five times a second, for four seconds before a real shot; match, minute, player, how it ended | the drawing |
| Real goal | the passes, places, times, names, score (World Cup 2018, Euro 2016) | how men run between two touches, the keeper, the ball's height |
| Best chance | three real shots: place, taker, how each ended. The number is how often 45,287 real shots from there went in | the picture |
| Penalty | taker, match, minute, side and height | the run-up, the ball |
| Free kick | taker, match, minute, place, which ninth of the goal it went in | the ball's flight, the wall, the keeper |
| Trick shot, Three kicks, Long ball, The bounce | nothing: real physics (gravity, drag, spin, bounce) run by `lib/readTheGame/yard/ball.ts` | everything |
| The dribbler, The skill, The tackle, Goal line, Offside | nothing | everything. **Never call these real**: no data we hold has offside calls |

| Data | Licence |
|---|---|
| SkillCorner Open Data (A-League 2024/25) | MIT |
| DFL, published by Bassek et al. (Bundesliga, 2. Bundesliga 2022/23) | CC BY 4.0 |
| Wyscout, published by Pappalardo et al. 2019 (World Cup 2018, Euro 2016, five leagues 2017/18) | CC BY 4.0 |

**University matches are left out on purpose** (Harry, 21 October 2026: professional data only). Wyscout marks a saved penalty as "off target" too, so only the ones that went in are used.

## Making the questions again

```
python3 tools/read-the-game/build.py       # tracked moments -> real-P/K/S/N.txt
python3 tools/read-the-game/facts.py       # goals and chances -> facts.json
npx tsx tools/read-the-game/yard.mts       # ball, people, penalties, free kicks -> yard.json (1 minute)
python3 tools/read-the-game/skills.py      # the skill and penalty clips -> moves.bin
python3 tools/read-the-game/things.py      # van, bin and skip out of Mind the Window -> things.glb
npx tsx tests/readTheGame.mts
```

After `build.py`, `ask.py`'s rule `good()` has the last word: a moment must have one clear best answer, a reason you can see, real danger and be readable on a phone. **Never rebuild once people are playing**: they compare marks.

## The marks

100 means: the professional's own pass; the right angle for the keeper; every red within a metre; the ball within 0.28 m (free kick), 0.6 m (long ball). A wrong button is 10, no answer 0. **The football IQ** is one curve over the five marks (`iq` in `lib/readTheGame/marks.ts`). The test plays a year of days with four made-up players and fails if they drift: random 76, an ordinary fan 101, a good one 115, an expert 134. When real results exist, set it by them instead.

## The pictures (`look/`)

Our own Blender renders: nothing bought, nothing generated. Python with `bpy` 5, numpy and Pillow.

| Script | Makes |
|---|---|
| `men.py` | the little footballer from the high camera, 12 moves, up to nine sides, in plain grey cloth. The game paints shirts, shorts and skin |
| `pitch.py` | the night stand with its boards, and the goal |
| `pack.py` | the small files the game loads (0.5 MB in all) |

The grass, mowing, lines, shadows, rings and light are drawn live by the game (`components/readTheGame/stage.ts`), so they stay sharp on any screen.

## Credits shown in the game

Real player positions from data of the Deutsche Fußball Liga (DFL), published by Bassek et al., Scientific Data 2025, CC BY 4.0. Changes made. · SkillCorner Open Data (MIT licence, © 2020 SkillCorner). · Shots: Wyscout public dataset, Pappalardo et al., Scientific Data 2019, CC BY 4.0. Changes made.
