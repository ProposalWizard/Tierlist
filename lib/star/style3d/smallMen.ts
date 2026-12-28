/**
 * SMALL MEN READ CLEANLY (Harry, 12 Oct 2026, on a Medium match crop: "I just don't
 * like how pixely the players look ... compared to [the Home player] it doesn't
 * seem the same"). A real-size man in the 3D match is ~35 px tall on a phone.
 * Sizes stay real (size3d.ts); these only change how such a small man is drawn:
 *
 * - `mediumDpr`: the drawing buffer's pixel ratio on Medium AND High (an iPhone screen is 3). Approved by Harry,
 *   12 Oct 2026: "that's how I WANTED THE CHARACTERS TO LOOK" (px 2.5, ink 2.2, flat cel).
 * - `outlinePx`: an ink line round every man, this many SCREEN pixels thick
 *   whatever his distance (the Home player's outline, kept at its on-screen
 *   thickness). 0: none (Medium had no outline before).
 * - `flatCel`: flat cel colour, 2–3 tones (no sky/grass gradient, no rim).
 * - `kitNoise`: the kit's fine weave and seam texture (mush at 35 px).
 * - `mapBias`: mip bias on the skin/hair picture (softer, flatter far away).
 *
 * Looks only; nothing reads the camera to size anything. The values are the pick from the
 * 12 Oct 2026 comparison sheets (scratchpad size1/14-*, 16-*): Harry chose 2.5 as the base, then the
 * thinner ink (2.2 px, Harry: the 2.8 one is not needed) with map bias 1.5.
 */
export const SMALL_MEN = {
  mediumDpr: 2.5,
  outlinePx: 2.2,
  flatCel: true,
  kitNoise: false,
  mapBias: 1.5,
  /** A man shorter than this in the picture (drawn pixels) draws fewer triangles, his ink line too. */
  coarseUnderPx: 90,
  /** ...with this many steps to his height (2.6 cm each). */
  coarseCells: 72,
};

/**
 * FAR, SMALL MEN (Harry, 12 Oct 2026: players look "blocky" when the camera is far, clear when close).
 * Cause: Medium draws the men with no anti-aliasing (no MSAA; the post pass leaves men's insides alone),
 * so on a man only 40–60 drawing pixels tall the 2.2 px ink and the hard light/shade step break into
 * stair-steps and specks that are a big share of him. Below `fromPx` drawing pixels tall the ink thins
 * (to `minK` of its width at `toPx`) and the light/shade step gets a soft edge one pixel wide
 * (people3d.ts outline, toon/shader.ts). At `fromPx` and above nothing changes. Drawing px = CSS px × 2.5.
 */
export const SMALL_INK = { fromPx: 70, toPx: 35, minK: 0.6 };

/**
 * A CAREER'S MEN (Harry, 28 Dec 2026: "don't like the outline / how blocky players are"): no line, and the story's own
 * rounded shading (storyMode/match/people.ts DRAW). The 2.2 px near-black line was as thick on a man 40 px tall as on one
 * who fills the picture, and flat cel took the roundness off him.
 *
 * `fillM`: the line had also filled him out: 2.2 px either side of an arm is ~2 cm of him. Without it the same body read
 * skinny (Harry, 28 Dec 2026: "why are you trying to go back to this skinny blocky model again"). So he is that much
 * fuller below the neck, in metres. No new body: same file, same height, same bones, same touch of the ball.
 */
export const CAREER_MEN = { outlinePx: 0, ink: "#3a3a3c", mapBias: 0.3, fillM: 0.021 };
