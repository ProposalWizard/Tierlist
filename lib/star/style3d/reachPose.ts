/**
 * A POSE LAID OVER WHATEVER CLIP A MAN IS IN, in the 3D match: the team-mate about to go for your ball, and the keeper who
 * spreads himself at your feet. Pictures only. Everything is read off the man's own bones, so a man of any height fits.
 *
 * `undo` first, every frame, before his clips move on: it puts back what was laid over last time, so nothing builds up.
 * Directions are his own: x to his left, y up, z the way he faces; places in metres from his root as he is drawn.
 */
import type * as THREE_NS from "three";
import type { Person3D } from "../people3d";
import { createLean, type Lean } from "./boneLean";

type T3 = typeof THREE_NS;
type V = [number, number, number];
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); };

/** `leans`: the match's own, so everything laid over a man comes off together (boneLean.ts). */
export function createReach(T: T3, leans: Lean = createLean(T)) {
  const { keep, putBack: undo } = leans;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), t = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion(), rq = new T.Quaternion();
  /** Turn a bone by `r` (a turn on the pitch), `w` of it. */
  const turn = (p: Person3D, o: THREE_NS.Object3D, r: THREE_NS.Quaternion, w: number) => {
    keep(p, o); o.parent!.getWorldQuaternion(pq); r.slerp(rq.identity(), 1 - w);
    o.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)).normalize(); o.updateMatrixWorld(true);
  };
  /** His own direction or place, on the pitch. */
  const dir = (p: Person3D, v: V) => t.set(...v).applyQuaternion(p.root.getWorldQuaternion(q)).clone();
  const place = (p: Person3D, v: V) => dir(p, v).add(p.root.getWorldPosition(a));
  const at = (p: Person3D, name: string): V => { const o = p.bones[name].getWorldPosition(a).sub(p.root.getWorldPosition(b)).applyQuaternion(p.root.getWorldQuaternion(q).invert()); return [o.x, o.y, o.z]; };
  /** Lower his hips by `m` metres and move them `x z`; what hangs below goes with them until the legs are put back (`limb`). */
  const hips = (p: Person3D, down: number, x = 0, z = 0) => {
    const h = p.bones.Hips; keep(p, h); h.getWorldPosition(a); a.add(dir(p, [x, -down, z]));
    h.parent!.updateWorldMatrix(true, false); h.position.copy(h.parent!.worldToLocal(a)); h.updateMatrixWorld(true);
  };
  /** A bone turned about one of his own axes, degrees. */
  const lean = (p: Person3D, name: string, axis: V, deg: number) => { const o = p.bones[name]; if (o?.parent) turn(p, o, new T.Quaternion().setFromAxisAngle(dir(p, axis).normalize(), (deg * Math.PI) / 180), 1); };
  /** Point the bone from `from` at `to` along his direction `v`. */
  const point = (p: Person3D, from: string, to: string, v: V, w = 1) => {
    const o = p.bones[from], e = p.bones[to]; if (!o?.parent || !e) return;
    d.copy(e.getWorldPosition(b)).sub(o.getWorldPosition(a)).normalize(); turn(p, o, new T.Quaternion().setFromUnitVectors(d, dir(p, v).normalize()), w);
  };
  /** Arm or leg: `end` to the place `to`, its middle joint bent towards `pole`. `w` of the way from where the clip has it. */
  const limb = (p: Person3D, root: string, mid: string, end: string, to: V, pole: V, w = 1) => {
    const A = p.bones[root], M = p.bones[mid], E = p.bones[end]; if (!A?.parent || !M || !E) return;
    const goal = place(p, to); A.getWorldPosition(a); M.getWorldPosition(b); E.getWorldPosition(c); goal.sub(c).multiplyScalar(w).add(c); // (part of the way: a place in between)
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), aim = goal.clone().sub(a), r = clamp(aim.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.995); aim.normalize();
    const pol = dir(p, pole); if (w < 1) pol.multiplyScalar(w).add(b.clone().sub(a).normalize().multiplyScalar(1 - w));
    n.copy(pol).addScaledVector(aim, -pol.dot(aim)).normalize();
    const cos = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1), knee = a.clone().addScaledVector(aim, l1 * cos).addScaledVector(n, l1 * Math.sqrt(1 - cos * cos)), foot = a.clone().addScaledVector(aim, r);
    d.copy(b).sub(a).normalize(); turn(p, A, new T.Quaternion().setFromUnitVectors(d, knee.clone().sub(a).normalize()), 1);
    d.copy(E.getWorldPosition(c)).sub(M.getWorldPosition(b)).normalize(); turn(p, M, new T.Quaternion().setFromUnitVectors(d, foot.sub(b).normalize()), 1);
  };
  /** Hip to ankle along the bones (m), however he stands. */
  const legLen = (p: Person3D): number => { const v = ["LeftUpLeg", "LeftLeg", "LeftFoot"].map((n) => at(p, n)); return Math.hypot(...v[0].map((x, i) => x - v[1][i])) + Math.hypot(...v[1].map((x, i) => x - v[2][i])); };
  return { undo, keep, legLen, hips, lean, point, limb, at };
}
export type Reach = ReturnType<typeof createReach>;

// ── the team-mate about to go ──
export const READY = {
  /** Down by this much of his leg; feet this much further apart (each); chest over (deg). */
  down: 0.085, apart: 0.12, step: 0.13, chest: 13,
  /** Into it and out of it (s). */
  into: 0.45, away: 0.16,
  /** He looks at you, then at the space, then at you: a round of this long (s). */
  round: 2.6,
};
/** Where he looks, 0 the man on the ball .. 1 the space he will run into, `t` s into waiting. */
export function glance(t: number, R = READY): number {
  const u = (t % R.round) / R.round;
  return smooth((u - 0.38) / 0.09) * (1 - smooth((u - 0.7) / 0.09));
}
/** `w` 0..1; `t` s into waiting; `eyes`: the way he is to look, from the way he faces (rad, + to his left). Before the root is drawn. */
export function readyPose(R: Reach, p: Person3D, w: number, t: number, eyes: number): void {
  if (w <= 0.002) return;
  p.root.updateMatrixWorld(true);
  const F = { L: R.at(p, "LeftFoot"), R: R.at(p, "RightFoot") }, s = R.legLen(p);
  const sway = Math.sin(t * 2.3) * 0.018 * s; // his weight from one foot to the other
  R.hips(p, READY.down * s * w + Math.abs(sway) * 0.4 * w, sway * w, 0.05 * s * w);
  R.lean(p, "Spine02", [1, 0, 0], READY.chest * 0.6 * w); R.lean(p, "Spine01", [1, 0, 0], READY.chest * 0.4 * w); R.lean(p, "neck", [1, 0, 0], -READY.chest * 0.7 * w);
  // one foot ahead of the other, both on their toes, where he stands
  for (const [side, f, k, z] of [["Left", F.L, 1, 1], ["Right", F.R, -1, -1]] as const) {
    const up = (z < 0 ? 0.075 : 0.02) * s * w;
    R.limb(p, `${side}UpLeg`, `${side}Leg`, `${side}Foot`, [f[0] + k * READY.apart * 0.5 * s * w, f[1] + up, f[2] + z * READY.step * s * w], [k * 0.25, 0, 1]);
    if (z < 0) R.lean(p, `${side}Foot`, [1, 0, 0], 20 * w);
    if (z < 0 && p.bones[`${side}ToeBase`]) R.lean(p, `${side}ToeBase`, [1, 0, 0], -20 * w);
    // arms bent, ready to drive
    R.point(p, `${side}Arm`, `${side}ForeArm`, [k * 0.42, -0.85, -0.3 * z], w); R.point(p, `${side}ForeArm`, `${side}Hand`, [-k * 0.12, -0.35, 1], w);
  }
  const e = (clamp(eyes, -1.25, 1.25) * 180) / Math.PI;
  R.lean(p, "Spine", [0, 1, 0], e * 0.15 * w); R.lean(p, "neck", [0, 1, 0], e * 0.35 * w); R.lean(p, "Head", [0, 1, 0], e * 0.5 * w);
}

// ── the keeper who spreads himself ──
export const SPREAD = {
  /** He is drawn this far behind the ball that meets him (of his leg), so that it meets his front. */
  back: 0.36,
  /** The match stops the ball about this far in front of him (m): he steps out to it. */
  front: 0.55,
  /** Struck from no further than this (m). */
  from: 6.6,
  /** The ball must pass within this of his middle (of his leg's length), and below this (of his leg). */
  wide: 0.98, high: 1.75,
  /** Out to it, held after the ball has met him, and up again (s). */
  out: 0.13, hold: 0.32, up: 0.42,
};
/** Does the ball meet him where a spread reaches, and where? Across him (+x of the pitch), up, and when. Null: it is not for a spread. */
export function spreadAt(ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number }, him: { x: number; y: number }, struck: { x: number; y: number }, leg: number, S = SPREAD): { x: number; z: number; t: number } | null {
  if (ball.vy >= -3 || Math.hypot(struck.x - him.x, struck.y - him.y) > S.from) return null;
  const t = (him.y + S.front - ball.y) / ball.vy;
  if (t < 0 || t > 0.6) return null;
  const x = ball.x + ball.vx * t - him.x, z = Math.max(0, ball.z + ball.vz * t - 4.9 * t * t);
  return Math.abs(x) <= S.wide * leg && z <= S.high * leg ? { x, z, t } : null;
}
/** `w` 0..1 how far into it. `ball`: where it meets him, his own frame (m); `holds`: he has it, so his hands close on it. */
export function spreadPose(R: Reach, p: Person3D, w: number, ball: V, holds: number): void {
  if (w <= 0.002) return;
  p.root.updateMatrixWorld(true);
  const Fy = R.at(p, "LeftFoot")[1], leg = R.legLen(p), k = ball[0] >= 0 ? 1 : -1, low = ball[1] < 0.72 * leg, near = k > 0 ? "Left" : "Right", far = k > 0 ? "Right" : "Left";
  const down = low ? 0.4 : 0.24, under = low ? 1 - smooth((Math.abs(ball[0]) / leg - 0.2) / 0.25) : 0; // right at his feet: the boot and both hands go down to it
  R.hips(p, down * leg * w, k * 0.1 * leg * w, 0.06 * leg * w);
  // his chest stays up, over to the ball's side
  R.lean(p, "Spine02", [1, 0, 0], -13 * w); R.lean(p, "neck", [1, 0, 0], 8 * w); R.lean(p, "Spine02", [0, 0, 1], -k * 7 * w);
  const reachX = low ? k * (Math.abs(ball[0]) + 0.04 * leg + under * 0.06 * leg) : k * 0.68 * leg;
  // the leg by the ball goes out along the grass to it, sole up; the other folds under him, on its toes
  R.limb(p, `${near}UpLeg`, `${near}Leg`, `${near}Foot`, [reachX, low ? Math.max(Fy, ball[1] * 0.9) : Fy, ball[2] - 0.12 * leg], [0, 0.5, 1], w);
  R.limb(p, `${far}UpLeg`, `${far}Leg`, `${far}Foot`, [-k * 0.6 * leg, Fy + 0.03 * leg, (low ? -0.22 : 0.05) * leg], [-k * 0.55, 0.1, 1], w);
  R.point(p, `${near}Foot`, `${near}ToeBase`, [k * 0.55, low ? 0.3 : -0.35, 0.8], w); R.point(p, `${far}Foot`, `${far}ToeBase`, [-k * 0.45, -0.85, 0.6], w);
  // arms wide and open; the one by a ball higher than his knee goes to it
  const sh = R.at(p, `${near}Arm`), arm = Math.hypot(...R.at(p, `${near}ForeArm`).map((v, i) => v - sh[i])) * 1.9;
  const hand = (side: string, s: number, isNear: boolean): V => {
    const o = R.at(p, `${side}Arm`), open: V = [o[0] + s * 0.86 * arm, o[1] - 0.42 * arm, o[2] + 0.28 * arm];
    const to: V = isNear && !low ? ball : open, hug: V = [ball[0] + s * 0.15 * leg, Math.max(ball[1], (under > 0 ? 0.2 : 0.55) * leg), ball[2]], g = Math.max(holds, under * 0.9);
    return [0, 1, 2].map((i) => to[i] + (hug[i] - to[i]) * g) as V;
  };
  R.limb(p, `${near}Arm`, `${near}ForeArm`, `${near}Hand`, hand(near, k, true), [k * 0.3, -0.6, -0.7], w);
  R.limb(p, `${far}Arm`, `${far}ForeArm`, `${far}Hand`, hand(far, -k, false), [-k * 0.3, -0.6, -0.7], w);
}
