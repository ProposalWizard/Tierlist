/**
 * ARMS SETTLED FOR HER OWN BODY (3 Dec 2026; RUL-3D-005: no body part inside another).
 *
 * The people clips were settled once against the men's bodies (tools/motionref/settle_clips.mts). A woman's
 * hips, thighs and middle are not a man's, and a kid's arms are shorter: sitting, w2's hands went 7.6 cm into
 * her thighs; in the hug her forearms went 11.5 cm into her middle (tools/motionref/arm_clearance.mts --live).
 *
 * So each body with its own file (the women w1-w3, the kids k1-k2) has its own copy of the arm tracks that went
 * in: tools/motionref/arm_clearance.mts --bake measures every clip on that body's own skin, frame by frame, and
 * turns the upper arm and the forearm just far enough out (smoothed over time) to clear it. What it found is a
 * small turn per bone per frame, kept in armFixData.json, and put on that body's own copy of the clip when it
 * loads (women3d.ts womanAnims). Nothing is done per frame; the game's live clearance (shoulderSet.clearArmsLive)
 * still runs after it for poses no clip made (a hand reached to a cup).
 *
 *   applyArmFix(T, clip, "toon-w2")   rewrites that clip's arm tracks for w2, once (a second call does nothing)
 */
import type * as THREE from "three";
import DATA from "./armFixData.json";

import { NEW_WOMEN } from "./newWomenFaces";
type Three = typeof import("three");
/** One clip on one body: samples a second, and for each arm bone, a turn per sample (x, y, z in thousandths; w is
 *  positive and follows from them; the clip's own local rotation is multiplied by it on the right). */
export interface ArmFixClip { fps: number; n: number; bones: Record<string, number[]> }
export const ARM_FIX = DATA as unknown as Record<string, Record<string, ArmFixClip>>;

/** Whose arms a file has: a new woman wears one of the first two women's bodies. */
export const armBody = (model: string): string => { const b = NEW_WOMEN[model.replace("toon-", "")]?.body; return b ? `toon-${b}` : model; };

const done = new WeakMap<THREE.AnimationClip, string>();
export function applyArmFix(T: Three, clip: THREE.AnimationClip, model: string): boolean {
  const fix = ARM_FIX[armBody(model)]?.[clip.name];
  if (!fix || done.get(clip) === model) return false;
  // test pages only: ?armfix=0 shows the clip as it was (the before picture)
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("armfix") === "0") return false;
  done.set(clip, model);
  // the fix's own samples, as turns
  const turns = new Array(fix.n);
  const q = new T.Quaternion(), d = new T.Quaternion();
  for (const [bone, D] of Object.entries(fix.bones)) {
    for (let i = 0; i < fix.n; i++) {
      const x = D[i * 3] / 1e3, y = D[i * 3 + 1] / 1e3, z = D[i * 3 + 2] / 1e3;
      turns[i] = new T.Quaternion(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))).normalize();
    }
    const k = clip.tracks.findIndex((t) => t.name === `${bone}.quaternion`);
    // a bone the clip does not move keeps its rest pose, which the turn was measured from: left as it is
    if (k < 0) continue;
    const src = clip.tracks[k];
    // the clip's own keys are kept (its motion is untouched), plus one at each fix sample; the turn between
    // two samples is eased from one to the next
    const keys: number[] = Array.from(src.times);
    for (let i = 0; i < fix.n; i++) keys.push(Math.min(clip.duration, i / fix.fps));
    const times = keys.sort((a, b) => a - b).filter((t, j, a) => j === 0 || t - a[j - 1] > 1e-5);
    const it = src.createInterpolant();
    const out = new Float32Array(times.length * 4);
    times.forEach((t, j) => {
      const v = it.evaluate(t) as ArrayLike<number>; q.set(v[0], v[1], v[2], v[3]);
      const f = Math.min(fix.n - 1, t * fix.fps), i0 = Math.floor(f), i1 = Math.min(fix.n - 1, i0 + 1);
      d.slerpQuaternions(turns[i0], turns[i1], f - i0);
      q.multiply(d).normalize();
      out.set([q.x, q.y, q.z, q.w], j * 4);
    });
    const tr = new T.QuaternionKeyframeTrack(`${bone}.quaternion`, times, Array.from(out));
    clip.tracks[k] = tr;
  }
  return true;
}
