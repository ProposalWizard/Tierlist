import { mulberry32 } from "./season";
import { REPS, visionSetup } from "./trialStages";
import { tiltFor } from "./cameraTilt";
import { frameForNewView } from "./matchView";
import { camToBox, passOf, visionCandidates, visionScenario, type VisionPicture } from "./visionRound";
import type { TrialProgress } from "./trial";

/**
 * FIND THE PASS IN THE TRIAL (card G6): five of training's own Pick the Pass
 * pictures (visionRound.ts), easiest first. Which ones is fixed by the trial,
 * so the same trial shows the same five.
 */

/** Each go's picture is one of the PICK_FROM closest-in of the FIT ones that suit the go best (a wide one draws the men too small to read in a second). */
const FIT = 20;
const PICK_FROM = 10;
/** How far away the furthest man in it is: how much pitch the picture has to show. */
const spread = (p: VisionPicture) => Math.max(...p.options.map(m => Math.hypot(m.x - p.ball.x, m.y - p.ball.y)));
/** Every man you may pick stands at least this far inside the pitch on a phone, or half of him is cut off (px). */
export const EDGE_PX = 24;
const PHONE = { W: 362, H: 622, tilt: 20 };
const seenWhole = new Map<string, boolean>();
/** Can you see all of every man on offer? Worked out with the match's own camera. */
export function allOnScreen(p: VisionPicture): boolean {
  const known = seenWhole.get(p.id);
  if (known !== undefined) return known;
  const { W, H, tilt } = PHONE;
  const sc = visionScenario(p);
  const viewport = frameForNewView(sc, H / W, false, tilt);
  const cam = { viewport, facing: sc.facing ?? "up", tilt: tiltFor(tilt, W, H), W, H };
  const ok = p.options.every(m => {
    const q = camToBox(cam, m);
    return q.x >= EDGE_PX && q.x <= W - EDGE_PX && q.y >= EDGE_PX * 1.5 && q.y <= H - 8;
  });
  seenWhole.set(p.id, ok);
  return ok;
}
/** After this many re-openings the pictures may come round again. */
const FRESH_FOR = 4;

/**
 * The five pictures, all different. A drill left half played comes back with
 * five NEW ones (`trial.reloads`), or it would be a memory test. Needs the
 * real moments loaded (visionRound.ts loadVisionMoments).
 */
export function trialPassPictures(trial: TrialProgress): VisionPicture[] {
  const reloads = Math.max(0, Math.floor(Number.isFinite(trial.reloads) ? trial.reloads : 0));
  let used = new Set<string>();
  let five: VisionPicture[] = [];
  // Played forward from the first time you saw the drill, so each time knows what the ones before it showed.
  for (let time = reloads - (reloads % FRESH_FOR); time <= reloads; time++) {
    const r = mulberry32((trial.seed ^ ((time + 1) * 0x9e3779b1)) >>> 0);
    if (time % FRESH_FOR === 0) used = new Set();
    five = [];
    for (let go = 0; go < REPS.vision; go++) {
      const { ask } = visionSetup(trial, go);
      const fresh = (real: boolean) => visionCandidates({ ...ask, real }).filter(p => !used.has(passOf(p)) && allOnScreen(p));
      // The two-man drawings are few: once you have seen them all, a real two-man moment.
      const own = fresh(ask.real);
      const pool = (own.length ? own : fresh(!ask.real)).slice(0, FIT)
        .sort((a, b) => spread(a) - spread(b)).slice(0, PICK_FROM);
      const pic = pool[Math.floor(r() * pool.length)];
      if (!pic) continue;
      used.add(passOf(pic));
      five.push(pic);
    }
  }
  return five;
}
