/**
 * OUR OWN JOG, RUN AND SPRINT for the 3D match. Hand-made: written as numbers, worked out on each man's own bones.
 *
 * Harry: "he still trots". The captured sprint took nearly six short steps a second. A footballer at full pace takes about
 * four, each more than two legs long: he pushes off far behind him, the heel folds up under him, the knee drives through
 * high, and his whole body leans from the ankles. That is what these are.
 *
 * How: a boot on the grass is worked out from the grass (its ball stays on one spot, so it cannot slide); in the air the
 * thigh and the knee follow the curves in GAITS; one smooth curve joins the two. Hips, shoulders and arms go round with them.
 * Angles in degrees. `leg`: his own hip to ankle; everything long is in legs, so every build runs its own size of stride.
 * Tests: tests/star/strideRun.mts.
 */
import type * as THREE_NS from "three";
import type { Person3D } from "../people3d";
import { FULL_THIGHS } from "../three3d/stride";

type T3 = typeof THREE_NS;
type V3 = THREE_NS.Vector3;
type Q = THREE_NS.Quaternion;
type Foot = "L" | "R";
/** A leg in the air: how far through the swing (0 off the grass, 1 down again), thigh forward, knee bent, toes down past square. */
type Air = [at: number, thigh: number, knee: number, toe: number];

export interface Gait {
  /** m/s with a 0.75 m leg, and steps a second. */
  speed: number; steps: number;
  /** The share of a stride (two steps) each boot is down; where its ball lands ahead of the hips (legs). */
  down: number; land: number;
  /** Hip joint over the ankle in the middle of a step (legs), and how far he rises between steps (m). */
  low: number; bob: number;
  /** The heel as the boot leaves the grass. */
  heel: number;
  air: Air[];
  /** Chest forward, and hips and shoulders turned against each other. */
  lean: number; hipTurn: number; chestTurn: number;
  /** Upper arm: furthest forward and back; elbow in front and behind; held off his side. */
  arm: [number, number]; elbow: [number, number]; out: number;
}
export const GAITS: Record<string, Gait> = {
  jog: {
    speed: 3.25, steps: 2.75, down: 0.25, land: 0.33, low: 0.93, bob: 0.05, heel: 44,
    air: [[0.24, -14, 72, 12], [0.48, 16, 88, 2], [0.7, 40, 66, -4], [0.87, 35, 34, -3]],
    lean: 17, hipTurn: 6, chestTurn: 10, arm: [14, -42], elbow: [96, 84], out: 15,
  },
  run: {
    speed: 5.2, steps: 3.05, down: 0.195, land: 0.34, low: 0.925, bob: 0.056, heel: 52,
    air: [[0.22, -16, 92, 14], [0.45, 24, 108, 3], [0.68, 58, 86, -4], [0.86, 48, 40, -3]],
    lean: 24, hipTurn: 8, chestTurn: 15, arm: [26, -56], elbow: [98, 88], out: 14,
  },
  sprint: {
    speed: 7.6, steps: 3.9, down: 0.18, land: 0.36, low: 0.91, bob: 0.05, heel: 58,
    air: [[0.2, -16, 94, 14], [0.42, 24, 111, 4], [0.66, 70, 93, -4], [0.85, 59, 42, -3]],
    lean: 30, hipTurn: 10, chestTurn: 18, arm: [38, -66], elbow: [96, 92], out: 13,
  },
};
/** The knee passing the other one swings out this far, so thick legs clear each other (PASS_FULL: the bodies with fuller thighs, three3d/stride.ts); and how close together the boots land (m either side). */
const PASS = 6.5, PASS_FULL = 8, TRACK = 0.075;
const FPS = 60, D = Math.PI / 180;
export const isOwnRun = (name: string): boolean => name in GAITS;

/** A smooth closed curve through (at, value), at in 0..1 round and round (no corner in it, nor in its slope). */
export function loopCurve(keys: [number, number][]): (u: number) => number {
  const k = [...keys].sort((a, b) => a[0] - b[0]), n = k.length, h = k.map((p, i) => (i + 1 < n ? k[i + 1][0] : k[0][0] + 1) - p[0]);
  const y = k.map((p) => p[1]), s = y.map((v, i) => (y[(i + 1) % n] - v) / h[i]);
  // the slope at each key so that the bend is continuous too: a small closed system, settled by going round it
  const m = s.map((v, i) => (v + s[(i + n - 1) % n]) / 2);
  for (let r = 0; r < 60; r++) for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n;
    m[i] = (3 * (s[p] * h[i] + s[i] * h[p]) - m[p] * h[i] - m[q] * h[p]) / (2 * (h[p] + h[i]));
  }
  return (u) => {
    let v = ((u % 1) + 1) % 1; if (v < k[0][0]) v += 1;
    let i = n - 1; while (i > 0 && k[i][0] > v) i--;
    const t = (v - k[i][0]) / h[i], q = (i + 1) % n, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * y[q] + (t3 - t2) * h[i] * m[q];
  };
}

export interface RunInfo { duration: number; loop: true; speed: number; plants: Record<Foot, [number, number][]>; travel: [number, number]; [k: string]: unknown }
const factsOf = (g: Gait, speed: number): RunInfo => {
  const d = 2 / g.steps, dn = g.down * d;
  return { duration: d, loop: true, speed, travel: [0, speed], plants: { L: [[0, dn]], R: [[d / 2, d / 2 + dn]] } };
};
/** What the match asks a clip (footballAnims.ts clipInfo), for a man with a 0.75 m leg. */
const facts: Record<string, RunInfo> = {};
export const runFacts = (name: string): RunInfo | null => (GAITS[name] ? (facts[name] ??= factsOf(GAITS[name], GAITS[name].speed)) : null);

/** From his hips up (this skeleton counts them downwards). */
const SPINE = ["Spine02", "Spine01", "Spine"];
/** One gait on this body. `rest`: every bone's own place and turn before anything moves him. The body must stand at the middle, unturned, every scale 1 (addRunClips sees to it). */
export function runClip(T: T3, inner: THREE_NS.Object3D, bones: Record<string, THREE_NS.Object3D>, rest: Map<THREE_NS.Object3D, [V3, Q]>, name: string, pass = PASS): { clip: THREE_NS.AnimationClip; info: RunInfo } | null {
  const g = GAITS[name];
  if (!g || !bones.Hips?.parent) return null;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
  const back = () => rest.forEach(([p, q], o) => { o.position.copy(p); o.quaternion.copy(q); });
  back(); inner.updateWorldMatrix(true, true);
  const W = (n: string) => bones[n].getWorldPosition(V()), TQ = (n: string) => bones[n].getWorldQuaternion(new T.Quaternion());
  // as he stands: every bone's turn and place in his own frame
  const q0 = new Map<string, Q>(), p0 = new Map<string, V3>();
  for (const n of Object.keys(bones)) { q0.set(n, TQ(n)); p0.set(n, W(n)); }
  const P = (n: string) => p0.get(n)!, sub = (a: string, b: string) => P(a).clone().sub(P(b));
  /** Turn that takes direction a (with hinge h) to b (with hinge k). */
  const frame = (d: V3, h: V3) => { const a = d.clone().normalize(), c = h.clone().addScaledVector(a, -h.dot(a)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a, c, a.clone().cross(c))); };
  const from = (a: V3, h: V3, b: V3, k: V3) => frame(b, k).multiply(frame(a, h).invert());
  const about = (a: V3, deg: number) => new T.Quaternion().setFromAxisAngle(a, deg * D);
  const S = { L: { n: "Left", s: 1 }, R: { n: "Right", s: -1 } } as const, FEET: Foot[] = ["L", "R"];
  const leg = {} as Record<Foot, { a: number; b: number; hip: V3; thigh: V3; shin: V3; heel: V3; ball: number; flat: Q }>;
  for (const f of FEET) {
    const { n } = S[f], toe = bones[`${n}ToeBase`] ? `${n}ToeBase` : `${n}Foot`;
    const thigh = sub(`${n}Leg`, `${n}UpLeg`), shin = sub(`${n}Foot`, `${n}Leg`), heel = sub(`${n}Foot`, toe);
    // (his boots point a little out as he stands; running they point ahead)
    const flat = about(Y, (Math.atan2(heel.x, heel.z) - Math.PI) / D * -1 + 3 * S[f].s);
    leg[f] = { a: thigh.length(), b: shin.length(), hip: sub(`${n}UpLeg`, "Hips"), thigh, shin, heel: heel.applyQuaternion(flat), ball: P(toe).y, flat };
  }
  const L = leg.L.a + leg.L.b, big = L / 0.75, v = g.speed * big, d = 2 / g.steps, info = factsOf(g, v);
  const pelvis = (u: number) => {
    // turned with the leg that goes forward, a touch down on the side that is in the air
    const c = Math.cos(2 * Math.PI * (u - g.down * 0.15)), s = Math.sin(2 * Math.PI * (u - g.down / 2));
    return about(Y, -g.hipTurn * c).multiply(about(X, g.lean * 0.45)).multiply(about(Z, 2.5 * Math.cos(2 * Math.PI * (u - g.down / 2)) + 0 * s));
  };
  const mid = g.down / 2, high = (u: number) => -Math.cos(4 * Math.PI * (u - mid)) * g.bob * big * 0.5;
  // the hips' height: so that the standing leg has its bend in the middle of a step
  const hipJoint = (f: Foot, u: number) => leg[f].hip.clone().applyQuaternion(pelvis(u));
  const ank = Math.hypot(leg.L.heel.y, 0) + leg.L.ball, h0 = ank + g.low * L + g.bob * big * 0.5 - hipJoint("L", mid).y;
  const hips = (u: number) => V(0, h0 + high(u), 0);
  /** Heel off the grass, through a step (0 down .. 1 off). */
  const heelUp = (w: number) => { const e = Math.max(0, (w - 0.3) / 0.7); return g.heel * e * e * (1.6 - 0.6 * e); };
  /** The leg in a step: thigh, knee, sideways, toe past square. `u`: his own clock (0: this boot lands). */
  let short = 0;
  const stand = (f: Foot, w: number): [number, number, number, number] => {
    const u = w * g.down + (f === "L" ? 0 : 0.5), up = heelUp(w), o = leg[f];
    const ball = V(S[f].s * TRACK * big, o.ball, g.land * L - v * d * g.down * w);
    const an = ball.add(o.heel.clone().applyQuaternion(about(X, up))), t = an.sub(hips(u)).sub(hipJoint(f, u));
    const side = Math.atan2(t.x, -t.y), down = Math.hypot(t.x, t.y), r = Math.hypot(down, t.z), far = Math.min(r, (o.a + o.b) * 0.997);
    short = Math.max(short, r - far);
    const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (o.a * o.a + o.b * o.b - far * far) / (2 * o.a * o.b))));
    const lift = Math.acos(Math.max(-1, Math.min(1, (o.a * o.a + far * far - o.b * o.b) / (2 * o.a * far))));
    const thigh = Math.atan2(t.z, down) + lift;
    return [thigh / D, knee / D, side / D, up - (knee - thigh) / D];
  };
  const curves = {} as Record<Foot, ((u: number) => number)[]>;
  for (const f of FEET) {
    const on = [0, 0.25, 0.5, 0.75, 1].map((w) => [w * g.down, ...stand(f, w)]);
    const off = on[4][3], in_ = on[0][3];
    const air = g.air.map(([a, th, kn, toe]) => [g.down + a * (1 - g.down), th, kn, off + (in_ - off) * a + S[f].s * pass * Math.sin(Math.PI * Math.min(1, a * 1.15)) , toe]);
    curves[f] = [1, 2, 3, 4].map((i) => loopCurve([...on, ...air].map((r) => [r[0], r[i]] as [number, number])));
  }
  const arms = {} as Record<Foot, { up: V3; fore: V3; h: V3 }>;
  for (const f of FEET) { const { n } = S[f], up = sub(`${n}ForeArm`, `${n}Arm`), fore = sub(`${n}Hand`, `${n}ForeArm`); arms[f] = { up, fore, h: up.clone().cross(Z) }; }

  const N = Math.round(d * FPS), times = Float32Array.from({ length: N + 1 }, (_, i) => (i / N) * d);
  const out = new Map<string, number[]>(), pos: number[] = [], last = new Map<string, Q>();
  const toLocal = new T.Matrix4().copy(bones.Hips.parent.matrixWorld).invert();
  const set = (n: string, w: Q) => {
    const o = bones[n]; if (!o?.parent) return;
    o.quaternion.copy(o.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(w)); o.updateMatrixWorld(true);
    const q = o.quaternion.clone(), p = last.get(n);
    if (p && p.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    last.set(n, q); if (!out.has(n)) out.set(n, []); out.get(n)!.push(q.x, q.y, q.z, q.w);
  };
  const turned = (n: string, r: Q) => { const q = q0.get(n); if (q) set(n, r.clone().multiply(q)); };
  for (let i = 0; i <= N; i++) {
    const u = (i % N) / N;
    back(); inner.updateWorldMatrix(true, true);
    const hp = hips(u).setX(0.012 * Math.cos(2 * Math.PI * (u - mid))), lp = hp.clone().applyMatrix4(toLocal);
    bones.Hips.position.copy(lp); pos.push(lp.x, lp.y, lp.z);
    const pel = pelvis(u); turned("Hips", pel);
    // the shoulders turn against the hips, his eyes stay where he is going
    const c = Math.cos(2 * Math.PI * (u - g.down * 0.15)), chest = about(Y, g.chestTurn * c).multiply(about(X, g.lean)).multiply(about(Z, -1.5 * Math.cos(2 * Math.PI * (u - mid))));
    SPINE.forEach((n, k) => turned(n, pel.clone().slerp(chest, [0.35, 0.7, 1][k])));
    turned("neck", chest.clone().slerp(about(X, g.lean * 0.5), 0.6)); turned("Head", about(X, g.lean * 0.22));
    for (const f of FEET) {
      const { n, s } = S[f], o = leg[f], w = f === "L" ? u : (u + 0.5) % 1;
      const [th, kn, side, toe] = w <= g.down + 1e-9 ? stand(f, w / g.down) : curves[f].map((q) => q(w));
      const roll = about(Z, side), dir = (a: number) => V(0, -Math.cos(a * D), Math.sin(a * D)).applyQuaternion(roll), hinge = X.clone().applyQuaternion(roll);
      turned(`${n}UpLeg`, from(o.thigh, X, dir(th), hinge)); turned(`${n}Leg`, from(o.shin, X, dir(th - kn), hinge));
      const pitch = kn - th + toe, still = w <= g.down ? 0 : pitch; // on the grass the toes stay flat as the heel comes up
      turned(`${n}Foot`, about(X, pitch).multiply(o.flat));
      if (bones[`${n}ToeBase`]) turned(`${n}ToeBase`, about(X, w <= g.down ? still : pitch - Math.max(0, 28 * (1 - (w - g.down) / 0.12)) * (g.heel / 58)).multiply(o.flat));
      // the arm goes back as his leg on that side goes forward
      const a = arms[f], k = 0.5 + 0.5 * -s * c, e = k * k * (3 - 2 * k) * 0.35 + k * 0.65;
      const lift = g.arm[1] + (g.arm[0] - g.arm[1]) * e, el = g.elbow[1] + (g.elbow[0] - g.elbow[1]) * e;
      const body = about(Y, g.chestTurn * c * 0.5), up = V(s * Math.sin(g.out * D), -Math.cos(g.out * D) * Math.cos(lift * D), Math.cos(g.out * D) * Math.sin(lift * D)).applyQuaternion(body);
      const inw = s * (-0.1 - 0.24 * e), fo = V(inw, -Math.cos((lift + el) * D), Math.sin((lift + el) * D)).normalize().applyQuaternion(body), hg = up.clone().cross(fo);
      if (bones[`${n}Shoulder`]) turned(`${n}Shoulder`, chest);
      turned(`${n}Arm`, from(a.up, a.h, up, hg)); turned(`${n}ForeArm`, from(a.fore, a.h, fo, hg)); turned(`${n}Hand`, from(a.fore, a.h, fo, hg));
    }
  }
  back(); inner.updateWorldMatrix(true, true);
  const tracks: THREE_NS.KeyframeTrack[] = [new T.VectorKeyframeTrack("Hips.position", times as never, pos as never)];
  out.forEach((q, n) => tracks.push(new T.QuaternionKeyframeTrack(`${n}.quaternion`, times as never, q as never)));
  info.short = short;
  return { clip: new T.AnimationClip(name, d, tracks), info };
}

const made = new Map<string, Record<string, { clip: THREE_NS.AnimationClip; info: RunInfo }>>();
const whose = new WeakMap<object, Record<string, { info: RunInfo }>>();
/** Give a man his own runs. Before footballAnims.ts addClips, which leaves a name he already has alone. `key`: the same build. */
export function addRunClips(T: T3, p: Person3D, key: string): void {
  const inner = p.root.children[0];
  if (!inner) return;
  let set = made.get(key);
  if (!set) {
    const at = p.root.position.clone(), ro = p.root.quaternion.clone(), sc = p.root.scale.clone(), par = p.root.parent;
    par?.remove(p.root); p.root.position.set(0, 0, 0); p.root.quaternion.identity(); p.root.scale.setScalar(1); p.root.updateMatrixWorld(true);
    // his body is drawn wider or taller than its bones: the run is worked out on the bones, and stretches with him
    const wide = inner.scale.clone(); inner.scale.setScalar(1); inner.updateMatrixWorld(true);
    set = {};
    for (const n of Object.keys(GAITS)) { const r = runClip(T, inner, p.bones, p.rest, n, FULL_THIGHS.has(key.split("|")[1]) ? PASS_FULL : PASS); if (r) set[n] = r; }
    inner.scale.copy(wide);
    p.root.position.copy(at); p.root.quaternion.copy(ro); p.root.scale.copy(sc); par?.add(p.root); p.root.updateMatrixWorld(true);
    made.set(key, set);
  }
  whose.set(p, set);
  for (const [n, r] of Object.entries(set)) {
    p.actions[n]?.stop();
    const a = p.mixer.clipAction(r.clip); a.play(); a.setEffectiveWeight(0); p.actions[n] = a;
  }
}
/** His own: `speed` is the pace its strides are made for on his bare bones: times his sizes along the way he runs (root and body, z), read as they are now. */
export const runInfoOf = (p: object, name: string): RunInfo | undefined => whose.get(p)?.[name]?.info;
