# Skill moves

Our own hand-made 3D clips of a man with the ball: step-over, body feint, La Croqueta and the rest. Nothing here comes
from video or motion capture: the moves are written as numbers, from watching how each one is done.

    python3 tools/skillmoves/build.py            every move: work it out, check it, write and pack the clip file
    python3 tools/skillmoves/build.py chop       one move (checks only)
      --sheets   a picture sheet per move in docs/research/pictures/2026-12-25-moves/
      --dry      check everything, write nothing

It needs python3 with numpy and Pillow, gcc (the little drawer), and node for the body files. No Blender, no browser.
The clip file is `public/star/anims3d/skills.glb`; packing it needs the tools named at the top of
`scripts/perf3d/shrink-models.mjs` (`SHRINK_TOOLS=<their folder>`). A move that fails a check stops the write.

## A move

One file in `moves/`. It says when each boot is on the grass and where, how the ball goes, when a boot meets it, and a
few accents (an arm thrown out, a dropped shoulder). `engine.py` works out the rest the same way for every move: the hips
follow from the feet (he falls off one leg and the next one catches him), the height dips after a landing, the pelvis and
chest lean and twist, the arms swing and trail. Read the top of `engine.py`, then `moves/stepover.py`.

- `x` is his left, `z` is forward, metres and seconds. Angles: pitch + leans forward, yaw + turns to his left, roll + tips
  his head to his right.
- `NAME LABEL ORDER`, `DUR`, `V_IN V_OUT` (his speed at each end), `FACE` (where he faces), `FEET`, `BALL`, `TOUCHES`.
- `GO` is the moment he leaves with the ball and `EXIT` the way he goes (degrees to his left).
- `P(...)` a boot on the grass, `V(...)` a place it passes in the air, `T(...)` a touch (it needs a V at that same moment:
  the boot is moved until its real skin meets the ball), `run(...)` the steps of a run out, `roll(...)` the ball going away.
- `CHEST PELVIS_ADD HEAD ARM_L ARM_R CROUCH LOOK HIPS KNEE_L KNEE_R` are the accents. `None` hands a part back.

- `HOLD` carries the ball on a boot between two touches (the elastico). `HAND_L HAND_R` put a hand on the grass.
- The ball is the one the match draws, 35 cm across (1.6 times life, RUL-3D-006). Build for that size, or boots go through it.
- What makes a man look real, and not a doll: shoulders turned one way while the hips turn the other; hips that drop on
  every plant; boots wide; eyes on the ball going in, up on the way out; one arm out and one bent, never the same pair
  twice; the near arm folds as he leaves (a straight one hangs by the ball from the low run camera).
- The men you sell are clips too: `buys` `reaches` `slides` (beaten) and `bites` (he falls for a step-over from a few
  metres off, and recovers). They have no ball to touch.

Write only the right-footed one. The game mirrors it for the left (`lib/star/style3d/skillClips.ts`).

## The checks (`check.py`)

Every touch within 2 cm of the ball on the boot's real skin, on all eight heads the match draws; the ball never inside a
leg; no body part inside another (the same volumes as `tools/motionref/body_overlap.mts`); no foot sliding while it
stands; no boot under the grass or floating over it; no leg asked to be longer than it is; no bone turning faster than a
body can.

## Files

`body.py` the match man (his real skin, made by `dump_body.mts` from `public/star/people3d/toon-p1..8.glb`), `solve.py`
from wishes to joint turns, `engine.py` from a move to a man, `check.py`, `draw.py` + `raster.c` the pictures, `build.py`.
