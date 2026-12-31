# Animate Claude's skill moves on our 3D footballer

For a YouTube film (16:9). Read first, nothing else needed:
- `../claude-answer.md`: the moves, step by step. The animation must show exactly those steps, in that order. Never swap in an easier move.
- `../../v64-ai-skill-move/kit/BUILD-THE-MOVE.md`: how, and what went wrong last time.
- `../../v64-ai-skill-move/move/move_test.py` (the example to copy) and `build_move.py` (the tool: DON'T edit it; tell the lead if it is wrong). Rig and helpers: `tools/anims3d/{rig,curves,clips}.py` (don't edit).

## Files
One file per clip, in this folder: `<move>_win.py` and `<move>_read.py`. NAME = the file name. LABEL = "".
`_win`: the defender buys it and the attacker gets past with the ball (2.6 to 4.5 s). He buys it LATE, as a real man reacting (0.2 to 0.3 s after what he sees).
`_read`: same attack, but the defender doesn't buy it and takes the ball cleanly (his boot on the ball, no foul). Import the attacker from the win file up to the moment it goes wrong; then he checks and stops.

Run from this folder:
`MOVES=$PWD MOVES_OUT=v88-claude-skill-moves/moves python3 ../../v64-ai-skill-move/move/build_move.py <name> --check` (then `--sheet --at 0.2,0.8,...`)
Output: `.recordings/v88-claude-skill-moves/moves/<name>/sheet.jpg` (never git).

The ball: `ball(t)` returns (x, z) or (x, z, height off the grass). A ball in the air follows gravity (9.81). `SPIN(t)` (optional) = turns so far, + forward, - backspin: only for a ball that slides or flies. Without it the ball rolls by itself.

## Must be true
- `--check` says ok on every line. No limb, boot, ball or man passes through another. Real contact at every touch, listed in TOUCHES.
- Both men's whole bodies, head to boots, and the ball in the picture for the whole clip, in every shot. SHOTS: shot 1 from the side at normal speed, moving with them; shot 2 the key moment at 0.4 speed from the angle that shows the trick best.
- It reads as a real footballer: weight over the standing foot, hips lead, arms balance, no sliding feet, no floating.
- LOOK at the sheet yourself, about 12 frames through the clip. Fix what looks wrong. A passing check is not enough.

## Don't
No `--film` (the lead renders). No git, no publishing, no paid tools, nothing in `public/`, `lib/` or `components/`. Never open `SPOILER-locked/` or `locked-seed.txt`. The disk has about 60 MB free: write only your sheets and scripts. At most 1 heavy process at a time, with `nice -n 5`.

## Hand back (short)
Per clip: file, length, check result, the second of each key moment (the lie, the defender's bite, the touch that beats him, the ball past him), what still looks weak. No code.
