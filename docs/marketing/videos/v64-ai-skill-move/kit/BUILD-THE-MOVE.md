# Build the AI's move on our 3D footballer (for Claude, on filming day)

Proved on 25 Dec 2026 with a made-up move, TEST MOVE 00. **Never put the test move in the video.** It is not the AI's answer.
Tools: `../move/build_move.py` (solve, check, export, film) and `../move/move_test.py` (the example to copy).
Output: `.recordings/v64-ai-skill-move/<name>/`, never in git. Nothing goes into the game.

## The steps

| # | Do this | Time on the test |
|---|---|---|
| 1 | Read the AI's steps and watch Harry's best try. Write the touches first: which foot, when, which part of the ball | not tested |
| 2 | Copy `move_test.py` to `move_real.py`. Change `NAME`. Set `LABEL = ""`, or the film says TEST on it | - |
| 3 | Write `ball(t)`, then the feet, then the hips, then arms and head. Then the defender: he buys the lie late, not early | about 2 min to write |
| 4 | `python3 build_move.py move_real --check` until every line says ok | 5 runs, about 3 min |
| 5 | `python3 build_move.py move_real --sheet --at 0.2,0.8,1.2,1.7` and LOOK at the pictures | in step 4 |
| 6 | `--glb`, then look at it on the game's real body (below) | about 1 min |
| 7 | `--film` (1920 x 1080, normal speed then slow motion). `--half` is the quick look | 11 min 29 s for 8.4 s of film, on a very busy machine (4 min 16 s of actual work) |

**Plan 1 to 2 hours for the real one** (REASONED, not measured): a strange move needs more rounds than a test Claude chose itself.
Send Harry the `--half` film first, so K5 is never waiting.

## Step 6: the real body
```
mkdir -p /tmp/sh && (cd /tmp/sh && npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 meshoptimizer sharp)
export SHRINK_TOOLS=/tmp/sh
node tools/mocap3d/unpack.mjs public/star/onebody/player.glb /tmp/sh/body.glb
python3 tools/mocap3d/look.py .recordings/v64-ai-skill-move/<name>/<name>.glb /tmp/sh/body.glb /tmp/sh/look <name>_att:8 <name>_def:8
```

## What the check measures (60 times a second)
- No limb, boot, ball or other man passes through another by more than 1 to 2 cm (RUL-3D-005).
- The boot is on the ball at every touch in `TOUCHES`: 2 cm gap at most.
- No bone changes length (RUL-3D-006). Both men are the game's own skeleton, one size.
- No bone turns more than 60 degrees between two frames.

It measures the film's simple bodies. The game's real body is only checked by eye.

## What went wrong on the test, and the fix
| Problem | Fix |
|---|---|
| The runner kept treading on the ball (12 cm into it) | The ball leaves faster than he runs. Set the ball ahead of the landing foot, not beside it |
| The shin went through the ball on the side-foot push | Hips stay behind the ball until the push, knee turned out |
| The first touch missed by 14 cm | Print the toe's place at that moment, then move the ball to it |
| The drawn shin got 6 cm longer | Fixed in the tool: the knee is solved again with fixed lengths |

These are true of the TEST only. Line H3 in the script may only use what goes wrong with the real move.

## If the AI's move cannot be built
A flip, a dive or both feet off the ground needs more keys, and could take the whole afternoon. Say so in the chat straight away.
Harry then films K5 with the AI's written answer, and the 3D goes in at the edit. Never swap in an easier move.
