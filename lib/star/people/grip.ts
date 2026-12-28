import type * as THREE from "three";
import { FINGER_NAMES, type FingerName, type FingerPose, type Person3D } from "../people3d";

/**
 * CLOSING A HAND ON A THING (25 Dec 2026).
 *
 * Harry, 24 Dec 2026: hands do not pick things up. A fixed fist cannot hold both a pen-thin microphone and a mug, so
 * the fingers are closed by touch instead: each finger folds, joint by joint from the knuckle, until it meets the
 * thing, and the thumb comes round the other side. Worked out once for each hand size and thickness, then remembered:
 * nothing is measured while the game runs.
 *
 * Everything here is in the hand's own frame, metres: a (towards the fingertips), p (out of the palm), t (towards the
 * thumb), from the wrist joint.
 */
type Three = typeof THREE;
type V = [number, number, number];
type Q = [number, number, number, number];
type Side = "L" | "R";

/** The thing in the hand, as its shape matters to the fingers. */
export interface GripThing {
  /** Half its thickness where the hand goes round it, metres. */
  r: number;
  /** A flat thing (a phone, a card): this wide from the palm's thumb side to the little finger's; `r` is then half its depth. */
  wide?: number;
  /** A flat thing's length along the fingers, metres (a phone's 0.15). */
  long?: number;
  /** A flat thing held by its near edge: fingers behind it, the thumb on its front (a sheet of paper, a clipboard). */
  edge?: boolean;
  /** The thumb: round the other side (a mic, a mug), along it (a door handle pushed down), or out of the way. */
  thumb?: "round" | "along" | "off";
}
export interface Grip {
  pose: FingerPose;
  /** The middle of the thing, in the hand's frame. */
  at: V;
}

/** One of the game's things, and how a hand holds it. Its own frame: +y up, +z its face (props3d.ts). */
export interface PropGrip extends GripThing {
  /** "fist" (default): it stands up out of the fist, the thumb's way. "fingers": it lies along the fingers, its face out of the palm. */
  way?: "fist" | "fingers";
  /** The hand holds it this far up from its grip point, metres. */
  slide?: number;
  /** Where its +x side goes, degrees from straight out of the palm towards the fingertips (a mug: its handle, clear of the fingers). */
  side?: number;
}

/**
 * HOW EVERY THING IS HELD: its size where the hand goes round it. A new prop needs one line here (or `hold` on the
 * prop itself, props3d.ts): never type finger bends for it, the hand closes on it by itself. A kind that is not here
 * is held as a handle 2.5 cm across.
 */
export const PROP_GRIPS: Record<string, PropGrip> = {
  mic: { r: 0.0135 },
  mug: { r: 0.0395, side: 0 },
  "water-bottle": { r: 0.035, slide: 0.03 },
  champagne: { r: 0.041, slide: 0.03 },
  flag: { r: 0.012 },
  "corner-flag": { r: 0.012 },
  phone: { r: 0.004, wide: 0.072, long: 0.15, way: "fingers", slide: 0.06 },
  watch: { r: 0.005, wide: 0.05, long: 0.05, way: "fingers" },
  clipboard: { r: 0.005, wide: 0.31, long: 0.23, edge: true, slide: 0.12 },
  ball: { r: 0.11, thumb: "off" },
};

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.sqrt(dot(a, a));
const qMul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qAx = (x: V, ang: number): Q => { const s = Math.sin(ang / 2); return [x[0] * s, x[1] * s, x[2] * s, Math.cos(ang / 2)]; };
const rot = (q: Q, v: V): V => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};

/** One finger's bones as plain numbers: places and rest turns inside the hand bone, metres. */
interface Chain { pos: V[]; rest: Q[]; axis: V[]; swing: V | null; dir: V; tip: number; rad: V }
export interface HandBones { side: Side; key: string; f: Record<FingerName, Chain>; a: V; p: V; t: V; len: number; thick: number }

/** The hand of this person, ready to be closed (null: a body without finger bones). */
export function handBones(T: Three, p: Person3D, side: Side): HandBones | null {
  const rig = p.fingers?.[side], hand = p.bones[side === "L" ? "LeftHand" : "RightHand"], fr = p.hand[side], meta = p.meta.fingers?.[side];
  if (!rig || !hand || !meta) return null;
  hand.updateWorldMatrix(true, false);
  // Its size from the volume, which no pose can change: a scale read off one side wobbles as the arm turns, so the
  // hand was "new" on most frames and was worked out again each time (up to half a second; measured 25 Dec 2026).
  const s = Math.round((Math.cbrt(Math.abs(hand.matrixWorld.determinant())) / p.unit) * 100) / 100 * p.unit, v3 = (v: THREE.Vector3, k = 1): V => [v.x * k, v.y * k, v.z * k], q4 = (q: THREE.Quaternion): Q => [q.x, q.y, q.z, q.w];
  // the file's own metres → his hand as he wears it (the look's hand scale)
  const worn = s / p.unit;
  const f = {} as HandBones["f"];
  for (const n of FINGER_NAMES) {
    const r = rig[n], rad = meta[n].rad ?? [0.009, 0.008, 0.007];
    f[n] = { pos: r.bones.map((b) => v3(b.position, s)), rest: r.rest.map(q4), axis: r.axis.map((a) => v3(a)), swing: r.swing ? v3(r.swing) : null, dir: v3(r.dir), tip: r.tipLen * s, rad: rad.map((x) => x * worn) as V };
  }
  const L = fr.len * worn, t = fr.thumb.clone().addScaledVector(fr.along, -fr.thumb.dot(fr.along)).normalize(), pm = fr.palm.clone().addScaledVector(fr.along, -fr.palm.dot(fr.along)).normalize();
  return { side, key: `${p.meta.file ?? p.meta.model}:${side}:${worn.toFixed(3)}`, f, a: v3(fr.along), p: v3(pm), t: v3(t), len: L, thick: (p.meta.hands[side].thick ?? 0.018) * worn };
}

/** The joints of one finger, bent (radians): knuckle, middle, last, tip, in the hand's frame (a, p, t). */
export function fingerAt(h: HandBones, n: FingerName, bend: V, swing = 0): V[] {
  const c = h.f[n], out: V[] = [];
  let q: Q = [0, 0, 0, 1], at: V = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    at = add(at, rot(q, c.pos[k]));
    q = qMul(q, c.rest[k]);
    if (k === 0 && c.swing && swing) q = qMul(q, qAx(c.swing, swing));
    if (bend[k]) q = qMul(q, qAx(c.axis[k], bend[k]));
    out.push(at);
  }
  out.push(add(at, rot(q, c.dir), c.tip));
  return out.map((v): V => [dot(v, h.a), dot(v, h.p), dot(v, h.t)]);
}

/** A round thing lies a little aslant across the hand, as the knuckles do: further out at the forefinger than at the little one. */
const SLANT = Math.tan((9 * Math.PI) / 180);
/** How far a point is from the thing's skin (minus: inside it). `c` its middle; it runs along t (a round one aslant). */
function skin(x: V, c: V, g: GripThing): number {
  const dp = x[1] - c[1];
  if (!g.wide) return Math.hypot((x[0] - c[0] - SLANT * (x[2] - c[2])) * Math.cos(Math.atan(SLANT)), dp) - g.r;
  // a flat thing lies along the fingers: deep in p, long in a, wide in t
  const q0 = Math.abs(dp) - g.r, q1 = Math.abs(x[2] - c[2]) - g.wide / 2, q2 = Math.abs(x[0] - c[0]) - (g.long ?? 0.15) / 2;
  return Math.hypot(Math.max(q0, 0), Math.max(q1, 0), Math.max(q2, 0)) + Math.min(Math.max(q0, q1, q2), 0);
}
/** The nearest a bone (its skin `r0` to `r1` thick) comes to the thing. */
function near(a: V, b: V, r0: number, r1: number, c: V, g: GripThing): number {
  let m = 9;
  for (let i = 0; i <= 6; i++) { const k = i / 6; m = Math.min(m, skin(add(a, sub(b, a), k), c, g) - (r0 + (r1 - r0) * k)); }
  return m;
}
/** The nearest two bones come to each other, skin to skin. */
function between(a: V, b: V, ra: number, c: V, d: V, rc: number): number {
  let m = 9;
  for (let i = 0; i <= 5; i++) { const x = add(a, sub(b, a), i / 5); for (let j = 0; j <= 5; j++) m = Math.min(m, len(sub(x, add(c, sub(d, c), j / 5)))); }
  return m - ra - rc;
}

const MOST: V = [1.6, 1.85, 1.25]; // radians: as far as a knuckle, a middle and a last joint fold
const FOUR: FingerName[] = ["index", "middle", "ring", "little"];
const done = new Map<string, Grip>();

/** Close the hand on a thing: where it sits in the hand, and every finger's bend. Remembered per hand and thing. */
export function closeOn(T: Three, p: Person3D, side: Side, g: GripThing): Grip | null {
  const h = handBones(T, p, side);
  if (!h) return null;
  const key = `${h.key}|${g.r.toFixed(4)}|${g.wide ?? 0}|${g.long ?? 0}|${g.edge ? "edge" : ""}|${g.thumb ?? "round"}`;
  let r = done.get(key);
  if (!r) { r = solve(h, g); done.set(key, r); }
  return r;
}

function solve(h: HandBones, g: GripThing): Grip {
  const L = h.len;
  // it lies in the crook of the fingers: a thin handle just past the knuckles, a mug back against the palm
  const kn = fingerAt(h, "middle", [0, 0, 0])[0];
  const web = fingerAt(h, "thumb", [0, 0, 0])[1][0] + 0.055 * L; // just past the thumb's root: where an edge stops
  const c: V = g.wide ? [g.edge ? web + (g.long ?? 0.15) / 2 : kn[0] + 0.02, h.thick + g.r + (g.edge ? 0.002 : 0.004), 0] : [kn[0] + 0.08 * L - 0.25 * Math.min(g.r, 0.0125) - 0.65 * Math.max(0, g.r - 0.0125), h.thick + g.r, 0];
  const pose: FingerPose = {};
  const bones: Record<string, V[]> = {};
  for (const n of FOUR) {
    const ch = h.f[n], b: V = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      // fold this joint until the bone past it (or the finger beyond) touches
      // (behind a flat thing a finger may lie straighter than at rest, so its tip does not come through it)
      let lo = g.wide ? -0.3 : 0, hi = MOST[k];
      const hits = (x: number) => { const t: V = [...b]; t[k] = x; const j = fingerAt(h, n, t); return near(j[k], j[k + 1], ch.rad[k], ch.rad[Math.min(2, k + 1)], c, g) < 0.0005; };
      if (hits(lo)) { b[k] = lo; continue; }
      let x = lo; const step = 0.06;
      while (x < hi && !hits(x + step)) x += step;
      lo = x; hi = Math.min(hi, x + step);
      for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (hits(m)) hi = m; else lo = m; }
      b[k] = lo;
    }
    if (!g.wide) { // a last joint that found nothing rests in a natural curl
      if (b[1] >= MOST[1] - 0.02) b[1] = 1.7; if (b[2] >= MOST[2] - 0.02) b[2] = 0.85;
    }
    pose[n] = b; bones[n] = fingerAt(h, n, b);
  }
  // the thumb: every sensible bend tried, the one that rests its pad on the thing (or on the fingers round it) kept
  const th = h.f.thumb, want = g.thumb ?? "round";
  let best = 1e9, tb: V = [0, 0, 0], sw = 0;
  if (want === "off") { tb = [-0.05, 0.05, 0.05]; sw = 0.1; } else for (let s = -0.1; s <= 1.31; s += 0.1) for (let x = -0.4; x <= 0.81; x += 0.15) for (let y = -0.1; y <= 1.01; y += 0.18) for (const z of [0.1, 0.3, 0.55]) {
    const j = fingerAt(h, "thumb", [x, y, z], s);
    const d1 = near(j[1], j[2], th.rad[0], th.rad[1], c, g), d2 = near(j[2], j[3], th.rad[1], th.rad[2] * 0.9, c, g);
    const pad = add(j[2], sub(j[3], j[2]), 0.7);
    let e = 60 * Math.max(0, -d1 - 0.001) + 80 * Math.max(0, -d2 - 0.001);
    if (want === "round") {
      // over the far side of it, towards the fingertips; a thin thing: over the fingers themselves
      const tipI = bones.index[3], goal: V = g.edge ? [web + 0.12 * L, c[1] + g.r + th.rad[2], 0.2 * L] : g.wide ? [c[0] - 0.01, c[1] + g.r, g.wide / 2 - 0.006] : [c[0] + 0.1 * g.r, c[1] + g.r + th.rad[2], Math.max(0.1 * L, bones.index[1][2] - 0.02)];
      e += 6 * len(sub(pad, goal)) + 3 * Math.max(0, d2) + (g.wide ? 0 : 1.5 * len(sub(pad, tipI)));
    } else {
      const goal: V = [c[0], c[1] + 0.2 * g.r, bones.index[0][2] + 0.45 * L]; // along it
      e += 8 * len(sub(pad, goal)) + 3 * Math.max(0, d2);
    }
    e += 0.012 * (Math.abs(x) + y + z); // the easiest hand of two that hold as well
    if (e >= best) continue; // touching the fingers only makes it worse: that slow sum is for the ones still in it
    let hit = 0;
    for (const n of FOUR) { const f = bones[n], rad = h.f[n].rad; for (let k = 0; k < 3; k++) for (let m = 1; m < 3; m++) hit = Math.max(hit, -between(j[m], j[m + 1], th.rad[m] * 0.9, f[k], f[k + 1], rad[k] * 0.9)); }
    e += 70 * Math.max(0, hit - 0.002);
    if (e < best) { best = e; tb = [x, y, z]; sw = s; }
  }
  pose.thumb = tb; pose.thumbSwing = sw;
  return { pose, at: c };
}

/** The thing's middle in the world, for a hand as it is posed now (matrices up to date), and the way it runs (`round`: aslant). */
export function gripPlace(T: Three, p: Person3D, side: Side, at: V, round = true): { pos: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3; along: THREE.Vector3 } {
  const b = p.bones[side === "L" ? "LeftHand" : "RightHand"], q = b.getWorldQuaternion(new T.Quaternion()), fr = p.hand[side];
  const along = fr.along.clone(), up = fr.palm.clone().addScaledVector(along, -fr.palm.dot(along)).normalize(), axis = fr.thumb.clone().addScaledVector(along, -fr.thumb.dot(along)).normalize();
  for (const v of [along, up, axis]) v.applyQuaternion(q);
  const pos = b.getWorldPosition(new T.Vector3()).addScaledVector(along, at[0]).addScaledVector(up, at[1]).addScaledVector(axis, at[2]);
  if (round) { axis.addScaledVector(along, SLANT).normalize(); along.addScaledVector(axis, -along.dot(axis)).normalize(); }
  return { pos, axis, up, along };
}

/** A prop in this hand as it is posed now: the fingers closed on it, and where its own grip point and its +y and +z go (world). */
export function gripProp(T: Three, p: Person3D, side: Side, g: PropGrip): { pose: FingerPose; pos: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3 } | null {
  const held = closeOn(T, p, side, g);
  if (!held) return null;
  const f = gripPlace(T, p, side, held.at, !g.wide);
  let y = f.axis, z = f.up;
  if (g.way === "fingers") y = f.along;
  else if (g.side !== undefined) {
    const k = (g.side * Math.PI) / 180, x = f.up.clone().multiplyScalar(Math.cos(k)).addScaledVector(f.along, Math.sin(k));
    z = x.cross(y).normalize();
  }
  return { pose: held.pose, pos: f.pos.addScaledVector(y, -(g.slide ?? 0)), axis: y, up: z };
}
