# Read the Game: where its questions and pictures come from

Every question is a real moment from a real professional match: where all 22 men and the ball were, five times a second, for the four seconds before a shot. 557 moments make 700 questions: 120 daily tests and 20 extra tests of five.

| Data | Matches | Moments used |
|---|---|---|
| SkillCorner Open Data (A-League 2024/25), MIT | 20 | about 72 in 100 |
| DFL, published by Bassek et al. (Bundesliga and 2. Bundesliga 2022/23), CC BY 4.0 | 7 | about 28 in 100 |

They are already in the project: `data/realmoments/` (its README says how they got there). **University matches are left out on purpose** (Harry, 21 October 2026: professional data only).

## Making the questions again

```
python3 tools/read-the-game/build.py      # about 40 s, needs numpy
npx tsx tests/readTheGame.mts             # about 10 s
```

It writes `public/read-the-game/t00.txt` to `t13.txt` (ten tests a file, about 34 KB each on the wire) and `lib/readTheGame/pack.json`. A moment that comes back with a different question waits at least 30 tests. **Never rebuild once people are playing**, unless the days already played stay exactly the same: they compare marks.

## The five questions and how they are marked (`ask.py`)

| Round | Question | 100 means |
|---|---|---|
| B | Where is the ball? | within 1.2 m of it; 5 m off is about 47 |
| P | Who gets it? | the pass the professional played. Another good one gets up to 85, by how good it was |
| D | Where should he be? | the spot, inside a 5.6 m ring, that leaves the attack least. A spot that cuts out the real pass is worth at least 93 in 100 of that |
| K | Where does the keeper stand? | the right angle for that shot, at the distance off his line that real keepers keep (`keepers.py`: 572 real shots) |
| S | Where were the reds? | each one within 1 m. Any red counts |

Nothing in the marking is a feeling. `model.py` holds two things learned from real football: how often a shot from a spot goes in (45,287 real shots), and which team-mate a professional passes to (255 real last passes, `choice.py`).

**The football IQ** is one curve over the five marks (`iq` in `lib/readTheGame/marks.ts`). The test plays all 120 days with four made-up players and fails if they drift: random tapping averages 71, an ordinary fan 102, a good one 119, an expert 135. When real results exist, set it by them instead.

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
