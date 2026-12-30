# Look check: a ruler for 3D people

`python3 scripts/lookcheck/lookcheck.py before.png after.png out.jpg --cells 3x1 --name w13`

From a post Harry sent (30 Dec 2026): "you ask a sculptor to work and never give them a ruler". Free tool: OpenCV
(`pip install opencv-python-headless`). Our own script; nothing of it is in the game.

1. Film before and after with the same camera, size and light: front, 45 degrees, side, back. Bodies also mid-run.
2. Background: one flat colour nobody wears (bright magenta). On our grey one, grey hair reads as holes.
3. Run it. Red bar = look there: thinner or fatter by over 3% in a tenth of the height, a hole you can see through,
   loose bits, a torn edge.
4. Fix the MODEL, never the camera, and film again. Three rounds at most, then say what is left.
5. Keep two views back (from above; in the match, small, in its light) and look at them only at the end.
6. It says where to look. A person still looks at the whole picture before Harry sees it.

## Every model at once

- `node scripts/lookcheck/models.mjs <outDir> [words…]` then `python3 scripts/lookcheck/models.py <outDir>`: every car, boot,
  prop and piece of furniture (261 things, about a minute), four sides, holes and wrong-way faces marked red. `people` as the
  first word does the bodies and heads instead.
- `node scripts/lookcheck/insideout.mjs <outDir> people`: hair and other solid pieces built inside out.
- Not faults: gaps in a fence, between fingers or wheel spokes, and loose hair files (hollow until they sit on a head).
