/**
 * THE HOME PLAYER'S BODY AFTER HIS MOVE IS SET (Harry, 31 Dec 2026: "looking weird when moving arms and stuff too"). The
 * moves were made on a thinner man, and some of them hold an arm out dead straight. Laid on every frame, from the pose alone:
 *   - his stance while he stands: feet a little apart, arms loose, his weight going from foot to foot;
 *   - his arms clear of his hips and thighs (the broader build);
 *   - hands on hips lie on his hips, not in them and not in the air beside them;
 *   - his boot on the ball while he rolls it (homeIdle.ts `sole`);
 *   - no wrist folded further than a wrist goes.
 */
import type * as THREE from "three";
import { homeRollBall, homeSway, type HomeIdlePose } from "./homeIdle";
import { relaxToonArms, turnBoneInBody, type Person3D } from "./people3d";

type Three = typeof THREE;
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Degrees: how far his arms stand off his body; metres between a hanging hand and his thigh; the most a wrist folds. */
export const HOME_ARM = { off: 2, hang: 0.045, wrist: 32 } as const;

export function homePose(T: Three, p: Person3D, st: Pick<HomeIdlePose, "idle" | "roll" | "rollZ" | "down" | "cheer">, t: number): void {
  if (st.idle > 0.01) {
    turnBoneInBody(T, p, "LeftUpLeg", [0, 0, 1], 3.2 * st.idle);
    turnBoneInBody(T, p, "RightUpLeg", [0, 0, 1], -3.2 * st.idle);
    relaxToonArms(T, p, 5 * st.idle, 9 * st.idle);
    const hips = p.bones.Hips;
    if (hips) { hips.position.x += (homeSway(t) / (p.unit || 0.01)) * st.idle; hips.updateMatrixWorld(true); }
  }
  soleOnBall(T, p, st);
  if (st.down > 0.01) { turnBoneInBody(T, p, "neck", [1, 0, 0], 9 * st.down); turnBoneInBody(T, p, "Head", [1, 0, 0], 13 * st.down); }
  const a = new T.Vector3(), b = new T.Vector3(), up = new T.Quaternion(), q = new T.Quaternion();
  for (const [side, s] of [["Left", 1], ["Right", -1]] as const) {
    const arm = p.bones[`${side}Arm`], fore = p.bones[`${side}ForeArm`], hand = p.bones[`${side}Hand`];
    if (!arm || !fore || !hand) continue;
    const dir = () => b.setFromMatrixPosition(fore.matrixWorld).sub(a.setFromMatrixPosition(arm.matrixWorld)).normalize();
    const level = smooth(-0.75, -0.1, dir().y); // 0 = hanging, 1 = straight out
    turnBoneInBody(T, p, `${side}Arm`, [0, 0, 1], s * HOME_ARM.off * (1 - level));
    if (st.idle > 0.01) hangClose(T, p, side, s, st.idle * (1 - level));
    keepOff(T, p, side, st.cheer ?? 0);
    // the wrist: his hand against his forearm, measured from how they lie at rest
    const rest = p.rest.get(hand as THREE.Bone)?.[1]; if (!rest) continue;
    const ang = (2 * Math.acos(Math.min(1, Math.abs(q.copy(rest).dot(hand.quaternion)))) * 180) / Math.PI;
    if (ang > HOME_ARM.wrist) { hand.quaternion.copy(up.copy(rest).slerp(hand.quaternion, (HOME_ARM.wrist + (ang - HOME_ARM.wrist) * 0.25) / ang)); hand.updateMatrixWorld(true); }
  }
}

/** His right boot up on the ball: hip and knee found for where the boot must be, the sole level on top of it. */
function soleOnBall(T: Three, p: Person3D, st: Pick<HomeIdlePose, "roll" | "rollZ">): void {
  if (st.roll < 0.002) return;
  const B = p.bones, hip = B.RightUpLeg, knee = B.RightLeg, foot = B.RightFoot; if (!hip?.parent || !knee || !foot) return;
  p.root.updateMatrixWorld(true);
  const H = new T.Vector3().setFromMatrixPosition(hip.matrixWorld), K = new T.Vector3().setFromMatrixPosition(knee.matrixWorld), A = new T.Vector3().setFromMatrixPosition(foot.matrixWorld);
  const inv = new T.Matrix4().copy(p.root.matrixWorld).invert(), a0 = A.clone().applyMatrix4(inv), flat = foot.getWorldQuaternion(new T.Quaternion()), ball = homeRollBall(st), k = st.roll;
  // his sole under his ankle, as he stands
  let sole = 9; const v = new T.Vector3(); for (const i of feel(T, p).boot) sole = Math.min(sole, p.body.getVertexPosition(i, v).applyMatrix4(p.body.matrixWorld).applyMatrix4(inv).y);
  // up first, then over it: the boot never goes through the ball
  const over = smooth(0.3, 1, k), rise = smooth(0, 0.62, k), up = a0.y + (ball[1] * 2 - 0.008 - sole) * rise + 0.03 * Math.sin(Math.PI * k), to = new T.Vector3(a0.x + (ball[0] - a0.x) * over, up, a0.z + (ball[2] - 0.075 - a0.z) * over).applyMatrix4(p.root.matrixWorld);
  const aim = (b: THREE.Object3D, from: THREE.Vector3, now: THREE.Vector3, want: THREE.Vector3) => {
    const turn = new T.Quaternion().setFromUnitVectors(now.clone().sub(from).normalize(), want.clone().sub(from).normalize()), pq = b.parent!.getWorldQuaternion(new T.Quaternion());
    b.quaternion.premultiply(pq.clone().invert().multiply(turn).multiply(pq)); b.updateMatrixWorld(true);
  };
  // (he is broader than his bones, so a leg that swings changes length a little: asked again from where it got to)
  const ask = to.clone(), soft = Math.min(1, k * 4);
  for (let go = 0; go < 4; go++) {
    K.setFromMatrixPosition(knee.matrixWorld); A.setFromMatrixPosition(foot.matrixWorld);
    const l1 = H.distanceTo(K), l2 = K.distanceTo(A), d = Math.min(l1 + l2 - 1e-3, H.distanceTo(ask)), n = ask.clone().sub(H).normalize();
    // the knee goes ahead and a little out to his own side
    const ahead = new T.Vector3(-0.3, 0, 1).transformDirection(p.root.matrixWorld); ahead.addScaledVector(n, -ahead.dot(n)).normalize();
    const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), s = Math.sqrt(Math.max(0, l1 * l1 - c * c)), at = H.clone().addScaledVector(n, c).addScaledVector(ahead, s);
    aim(hip, H, K, go ? at : K.clone().lerp(at, soft)); // (from his own knee into it, no jump at the start)
    aim(knee, new T.Vector3().setFromMatrixPosition(knee.matrixWorld), new T.Vector3().setFromMatrixPosition(foot.matrixWorld), ask);
    if (soft < 1) break;
    ask.add(to).sub(v.setFromMatrixPosition(foot.matrixWorld));
  }
  foot.quaternion.copy(knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(flat)); foot.updateMatrixWorld(true);
}
/** Some places on each hand and forearm, and his trunk at the waist: half across, half deep, and how far its middle is from
 *  the line from his hips to his neck (metres on his own frame). Read off his own body, once a man. */
interface Feel { Left: number[]; Right: number[]; x: number; z: number; mid: number; /** The same by height, in BANDS steps from his hips up. */ at: { x: number; z: number; mid: number }[]; /** Places all over his waist and hips. */ waist: number[]; /** Under his right boot. */ boot: number[] }
/** A trunk is rounder than a box and squarer than an oval. */
const TOUCH = 0.015, SQUARE = 2.8, HANDS = 70;
const BANDS = 9, BAND = 0.09;
const FEEL = new WeakMap<object, Feel>();
function feel(T: Three, p: Person3D): Feel {
  const g = p.body.geometry, had = FEEL.get(g); if (had) return had;
  const SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), P = g.getAttribute("position"), sk = p.body.skeleton, bones = sk.bones;
  const out: Feel = { Left: [], Right: [], x: 0.2, z: 0.17, mid: 0, at: [], waist: [], boot: [] }, name = new Array<string>(SI.count);
  for (let i = 0; i < SI.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (SW.getComponent(i, q) > SW.getComponent(i, k)) k = q; name[i] = bones[SI.getComponent(i, k)]?.name ?? ""; }
  for (const side of ["Left", "Right"] as const) {
    const hand: number[] = [], fore: number[] = [];
    name.forEach((n, i) => { if (n.startsWith(`${side}Hand`)) hand.push(i); else if (n === `${side}ForeArm`) fore.push(i); });
    for (const [l, n] of [[hand, HANDS], [fore, 40]] as const) for (let i = 0; i < Math.min(n, l.length); i++) out[side].push(l[Math.floor((i * l.length) / n)] ?? l[0]);
  }
  const rest = (n: string) => new T.Vector3().setFromMatrixPosition(sk.boneInverses[bones.findIndex((b) => b.name === n)].clone().invert());
  const hips = rest("Hips"), neck = rest("neck"); let x = 0, lo = 9, hi = -9;
  for (let i = 0; i < P.count; i++) {
    const u = (P.getY(i) - hips.y) / (neck.y - hips.y); if (u < 0.02 || u > 0.5 || !/^(Hips|Spine|LeftUpLeg|RightUpLeg)/.test(name[i])) continue;
    const z = P.getZ(i) - (hips.z + (neck.z - hips.z) * u); x = Math.max(x, Math.abs(P.getX(i))); lo = Math.min(lo, z); hi = Math.max(hi, z);
  }
  if (x > 0.05) { out.x = x + 0.006; out.z = (hi - lo) / 2 + 0.006; out.mid = (hi + lo) / 2; }
  for (let k = 0; k < BANDS; k++) {
    let bx = 0, a = 9, b = -9; const u0 = k * BAND;
    for (let i = 0; i < P.count; i++) {
      const u = (P.getY(i) - hips.y) / (neck.y - hips.y); if (Math.abs(u - u0) > BAND || !/^(Hips|Spine|LeftUpLeg|RightUpLeg)/.test(name[i])) continue;
      const z = P.getZ(i) - (hips.z + (neck.z - hips.z) * u); bx = Math.max(bx, Math.abs(P.getX(i))); a = Math.min(a, z); b = Math.max(b, z);
    }
    out.at.push(bx > 0.05 ? { x: bx + 0.008, z: (b - a) / 2 + 0.008, mid: (a + b) / 2 } : { x: out.x, z: out.z, mid: out.mid });
  }
  { const all: number[] = []; for (let i = 0; i < P.count; i++) { const u = (P.getY(i) - hips.y) / (neck.y - hips.y); if (u > -0.15 && u < 0.75 && /^(Hips|Spine|LeftUpLeg|RightUpLeg)/.test(name[i])) all.push(i); } for (let i = 0; i < Math.min(500, all.length); i++) out.waist.push(all[Math.floor((i * all.length) / Math.min(500, all.length))]); }
  { const all: number[] = []; name.forEach((n, i) => { if (/^Right(Foot|Toe)/.test(n)) all.push(i); }); all.sort((i, j) => P.getY(i) - P.getY(j)); out.boot = all.slice(0, 40); }
  FEEL.set(g, out); return out;
}
/** Standing, a hand hangs by his thigh: the arm that swings out wide comes in to it (his own width, so on every build). */
function hangClose(T: Three, p: Person3D, side: "Left" | "Right", s: number, w: number): void {
  const f = feel(T, p), hips = p.bones.Hips, arm = p.bones[`${side}Arm`]; if (!hips || !arm || w <= 0) return;
  const v = new T.Vector3(), h = new T.Vector3(), S = new T.Vector3(), inv = new T.Matrix4();
  p.root.updateMatrixWorld(true); inv.copy(p.root.matrixWorld).invert(); h.setFromMatrixPosition(hips.matrixWorld).applyMatrix4(inv); S.setFromMatrixPosition(arm.matrixWorld).applyMatrix4(inv);
  let gap = 9, y = 0; for (const i of f[side]) { p.body.getVertexPosition(i, v).applyMatrix4(p.body.matrixWorld).applyMatrix4(inv); const g = s * (v.x - h.x) - f.x; if (g < gap) { gap = g; y = v.y; } }
  const by = gap - HOME_ARM.hang; if (by > 0) turnBoneInBody(T, p, `${side}Arm`, [0, 0, 1], (-s * w * Math.min(16, (by / Math.max(0.2, S.y - y)) * 57.3)));
}
/** A hand on his hip or across his front lies on him, not in him: the arm turns at the shoulder until it does. `rest`: and a fist held
 *  just off his hip with the elbow out comes in and rests there. */
function keepOff(T: Three, p: Person3D, side: "Left" | "Right", rest = 0): void {
  const B = p.bones, arm = B[`${side}Arm`], hips = B.Hips, neck = B.neck; if (!hips || !neck || !arm.parent) return;
  const inv = new T.Matrix4(), v = new T.Vector3(), w = new T.Vector3(), S = new T.Vector3(), lo = new T.Vector3(), hi = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion(), c = new T.Vector3(), rq = new T.Quaternion();
  const f = feel(T, p), spots = f[side], inner = p.root.children[0]?.scale, sx = inner?.x ?? 1, sz = inner?.z ?? 1;
  const fore = B[`${side}ForeArm`], hand = B[`${side}Hand`], out = new T.Vector3(), spot = new T.Vector3();
  const at = (b: THREE.Object3D, o: THREE.Vector3) => o.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
  /** The deepest place in him (metres): `out` is the way off him there. */
  const look = (): number => {
    p.root.updateMatrixWorld(true); inv.copy(p.root.matrixWorld).invert(); p.root.getWorldQuaternion(rq);
    at(hips, lo); at(neck, hi); at(arm, S); let best = 0;
    for (const i of spots) {
      p.body.getVertexPosition(i, v).applyMatrix4(p.body.matrixWorld).applyMatrix4(inv);
      const u = (v.y - lo.y) / (hi.y - lo.y || 1); if (u < -0.12 || u > 0.8) continue;
      const b = Math.min(BANDS - 1.001, Math.max(0, u / BAND)), k = Math.floor(b), m = b - k, A = f.at[k], C = f.at[k + 1], ax = (A.x + (C.x - A.x) * m) * sx, az = (A.z + (C.z - A.z) * m) * sz;
      c.copy(lo).lerp(hi, Math.max(0, u)); c.z += (A.mid + (C.mid - A.mid) * m) * sz;
      const dx = v.x - c.x, dz = v.z - c.z, r = (Math.abs(dx / ax) ** SQUARE + Math.abs(dz / az) ** SQUARE) ** (1 / SQUARE); if (r < 1e-3 || r >= 1) continue;
      const by = Math.hypot(dx, dz) * (1 / r - 1) * Math.min(1, (u + 0.12) / 0.12, (0.8 - u) / 0.2);
      if (by > best) { best = by; out.set(dx / (ax * ax), 0, dz / (az * az)).normalize(); spot.copy(v); }
    }
    return best;
  };
  /** How far his hand is from his waist, place to place (under 0: in him). */
  const near = (): number => {
    look(); let best = 9; const N = p.body.geometry.getAttribute("normal"), M = new T.Matrix4().multiplyMatrices(inv, p.body.matrixWorld);
    const his = f.waist.map((i) => { const at = p.body.getVertexPosition(i, new T.Vector3()).applyMatrix4(M), n = p.body.applyBoneTransform(i, new T.Vector3().fromBufferAttribute(N, i).multiplyScalar(0.01).add(v.fromBufferAttribute(p.body.geometry.getAttribute("position"), i))).applyMatrix4(M).sub(at).normalize(); return { at, n }; });
    for (const i of spots) {
      p.body.getVertexPosition(i, v).applyMatrix4(M); let d = 9, h = his[0];
      for (const k of his) { const e = v.distanceToSquared(k.at); if (e < d) { d = e; h = k; } }
      d = Math.sqrt(d); if (d > 0.3) continue; const deep = v.sub(h.at).dot(h.n); if (deep < 0) d = deep; // (under his skin)
      best = Math.min(best, d);
    }
    return best;
  };
  const turn = (by: number) => {
    v.copy(spot).sub(S); const L = v.length() || 1; w.copy(v).cross(out); if (w.lengthSq() < 1e-6) return;
    // (the turn in his own frame, then in the shoulder's)
    w.normalize().applyQuaternion(rq); arm.parent!.getWorldQuaternion(pq); q.setFromAxisAngle(w, Math.max(-0.35, Math.min(0.35, by / L)));
    arm.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); arm.updateMatrixWorld(true);
  };
  /** One swing of the arm, straight in or out from his middle; halved down to where hand and forearm just lie on him, so it never flickers. */
  const swinger = () => {
    look(); spot.set(0, 0, 0); for (let n = 0; n < HANDS && n < spots.length; n++) spot.add(p.body.getVertexPosition(spots[n], v)); spot.divideScalar(Math.min(HANDS, spots.length)).applyMatrix4(p.body.matrixWorld).applyMatrix4(inv);
    c.copy(lo).lerp(hi, (spot.y - lo.y) / (hi.y - lo.y || 1)); c.z += f.mid * sz; const way = spot.clone().sub(c).setY(0).normalize(), hand0 = spot.clone(), was = arm.quaternion.clone();
    const swing = (by: number) => { arm.quaternion.copy(was); arm.updateMatrixWorld(true); spot.copy(hand0); out.copy(way); at(arm, S); turn(by); };
    return swing;
  };
  let hold = 0;
  if (rest > 0.01 && fore && hand) {
    // the elbow is bent and the hand is close: that is a hand on a hip
    const A = v.setFromMatrixPosition(arm.matrixWorld).clone(), E = v.setFromMatrixPosition(fore.matrixWorld).clone(), H = v.setFromMatrixPosition(hand.matrixWorld).clone();
    const bent = smooth(0.35, 0.8, E.clone().sub(A).angleTo(H.sub(E))) * rest;
    const d0 = bent > 0.01 ? near() : 9; hold = bent * (1 - smooth(0.1, 0.15, d0));
    if (hold > 0.01) {
      const swing = swinger(); let a = -0.16, b = 0.3; for (let go = 0; go < 7; go++) { const m = (a + b) / 2; swing(m); if (near() > TOUCH) b = m; else a = m; }
      const by = (a + b) / 2; swing(by < 0 ? by * hold : by);
    }
  }
  for (let go = 0; go < 8; go++) { const deep = look() * (1 - hold); if (deep < 0.002) break; turn(deep); }
  if (rest > 0.01 && near() < 0) { const swing = swinger(); let a = 0, b = 0.3; for (let go = 0; go < 6; go++) { const m = (a + b) / 2; swing(m); if (near() > 0.004) b = m; else a = m; } swing(b); }
}
