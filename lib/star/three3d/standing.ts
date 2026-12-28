/**
 * HOW PEOPLE STAND (Harry, 25 Dec 2026, on the garden picture: "why is the left leg so wonky").
 *
 * WHAT WAS WRONG, measured on every body with scripts/people3d/kneeLine.mts. The motion-capture idle was cut out of a
 * man in half a step: his left knee bent 30 degrees and pushed 9 cm out to the side of his own hip-to-ankle line, the
 * right one straight, the left boot 2.7 cm off the ground. The idle_relaxed clips stood with one foot 40 cm in front of
 * the other (a step he never finishes, seen from the side), the knees 4 to 7 cm out and the trunk tipped forward.
 * Every standing person in every 3D place rests on one of these.
 *
 * THE FIX, once per body, clip and stance when a person is made (cached, no cost while playing). The arms, the head and
 * the clip's own small sway stay; the lower half is stood again:
 *   - both feet flat on the ground at the body's own ankle height, held still for the whole loop, a natural way apart;
 *   - each knee points where its foot points, softly bent (two-bone IK with the foot's own direction as the pole);
 *   - the hips over the feet, tipped the way weight tips them, the back and shoulders answering the other way.
 * THREE STANCES (even, weight on the left leg, weight on the right leg), dealt by who he is, so a group is not one man
 * copied. A person keeps his in every standing clip (idle, talk, nod, clap …), so his feet stay put between them.
 * `?stand=0` on any 3D page (STAND=0 in the tests): the clips as the files have them. Test: tests/star/standKnees.mts.
 */
import type * as THREE from "three";

type Three = typeof import("three");

export type StanceId = "even" | "left" | "right";
interface Foot { x: number; z: number; yaw: number }
interface Stance {
  /** The hips across towards his left, as a share of the hip joints' width. */
  shift: number;
  /** Degrees: the hips' left side up; the hips and chest turned to his left; the chest's left side up. */
  roll: number; yaw: number; chestRoll: number; chestYaw: number;
  /** Each ankle: across from the middle (share of the hips' width), forward (metres on a 0.75 m leg), toes out (degrees). */
  L: Foot; R: Foot;
  /** How bent the straighter knee is (degrees). */
  bend: number;
}
const LEFT: Stance = { shift: 0.2, roll: 5, yaw: 5, chestRoll: -3, chestYaw: -2, L: { x: 0.5, z: -0.015, yaw: 12 }, R: { x: 0.64, z: 0.045, yaw: 20 }, bend: 4 };
const mirror = (s: Stance): Stance => ({ ...s, shift: -s.shift, roll: -s.roll, yaw: -s.yaw, chestRoll: -s.chestRoll, chestYaw: -s.chestYaw, L: s.R, R: s.L });
export const STANCES: Record<StanceId, Stance> = {
  even: { shift: 0.1, roll: 2.4, yaw: 3, chestRoll: -1.2, chestYaw: -2, L: { x: 0.54, z: -0.01, yaw: 14 }, R: { x: 0.62, z: 0.03, yaw: 18 }, bend: 3 },
  left: LEFT, right: mirror(LEFT),
};
/** The clips a person stands in: the lower half is stood again. */
export const STANDING_CLIPS = new Set(["idle", "idle_relaxed", "idle_relaxed_m", "idle_talk", "talk", "nod", "applause", "shirt_hold", "wave", "boss-idle", "boss-talk", "boss-wave"]);
/** Clips that move his feet: hips and feet stay exactly as they are, only the knees are turned to where the feet point. */
export const KNEES_ONLY_CLIPS = new Set(["frustrated"]);
/**
 * Clips done on the spot whose capture had a bad toe marker (28 Dec 2026, Home's fist pump: the left toe cap bent 57
 * degrees up and both boots rolled 20 degrees over, so his black sole faced you for as long as he celebrated). While a
 * foot is down its boot is laid level and its toe cap flat; the ankles, knees, hips and any step or hop stay as they are.
 * Measure any clip: scripts/people3d/footRoll.mts.
 */
export const LEVEL_FEET_CLIPS = new Set(["celebrate", "celebrate_fist", "celebrate_roar", "celebrate_pump", "celebrate_jump", "dejected", "hug", "handshake", "point", "frustrated"]);
/**
 * A man sat smartly (the boss at his desk, both men signing): his knees over his feet. The capture sat on a bench, knees
 * 42 cm apart; on a bench that is a man at ease, in an office it is not. The hips and everything above stay as they are.
 */
export const SMART_SEAT_CLIPS = new Set(["boss-sit"]);
/** Smartly sat: each ankle from the middle, as a share of the hips' width, and its toes out (degrees). */
const SEAT_FOOT = { x: 0.66, yaw: 12 };
/** Where the feet stand, metres in front of the person's own spot (the capture stood them 14 cm behind it). */
const FEET_Z = -0.08;
/** The trunk may lean this much more than the body's own rest (degrees). */
const LEAN_MAX = 3;

export function standingOn(): boolean {
  try {
    if (typeof window === "undefined") return !(typeof process !== "undefined" && process.env?.STAND === "0");
    return new URLSearchParams(window.location.search).get("stand") !== "0";
  } catch { return true; }
}

/** Your player stands evenly, always; anyone else by his id. */
export function stanceFor(who: string | undefined, you: boolean): StanceId {
  if (you || !who) return "even";
  let h = 2166136261;
  for (const c of `${who}#stance`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h ^= h >>> 15;
  return (["left", "right", "even"] as const)[(h >>> 0) % 3];
}

interface Made { name: string; times: Float32Array; values: Float32Array; pos?: boolean }
const CACHE = new Map<string, Made[] | null>();
export type RestPose = Map<THREE.Bone, [THREE.Vector3, THREE.Quaternion]>;

/**
 * Stand one clip (a person's own copy, its hips' position still in the clip file's size). `k`: that position's scale on
 * this body. `key`: the body file (stride.ts strideKey). Works in the person's own unscaled frame from the rest pose.
 */
export function standClip(T: Three, inner: THREE.Object3D, bones: Record<string, THREE.Bone>, rest: RestPose, clip: THREE.AnimationClip, k: number, key: string, stance: StanceId, smart = false): boolean {
  const seat = SMART_SEAT_CLIPS.has(clip.name) || (smart && clip.name === "sitidle");
  const kneesOnly = KNEES_ONLY_CLIPS.has(clip.name);
  const feetOnly = LEVEL_FEET_CLIPS.has(clip.name);
  if (!(seat || kneesOnly || feetOnly || STANDING_CLIPS.has(clip.name)) || !standingOn()) return false;
  const ck = `${key}|${clip.name}|${clip.duration.toFixed(4)}|${seat ? "seat" : kneesOnly || feetOnly ? "" : stance}`;
  let made = CACHE.get(ck);
  if (made === undefined) {
    // (the boots first where both are asked for: the knees go where the levelled boots point)
    const run = (how: "stand" | "knees" | "seat" | "feet") => solve(T, inner, bones, rest, clip, k, STANCES[stance], how);
    const feet = feetOnly ? run("feet") : null;
    if (feet && kneesOnly) wear(T, clip, feet);
    made = feet && !kneesOnly ? feet : run(seat ? "seat" : kneesOnly ? "knees" : "stand");
    if (made && feet && kneesOnly) { const knees = made; made = [...feet.filter((t) => !knees.some((x) => x.name === t.name)), ...knees]; }
    CACHE.set(ck, made);
  }
  if (!made) return false;
  wear(T, clip, made);
  return true;
}
function wear(T: Three, clip: THREE.AnimationClip, made: Made[]) {
  const names = new Set(made.map((t) => t.name));
  clip.tracks = clip.tracks.filter((t) => !names.has(t.name));
  for (const t of made) clip.tracks.push(new (t.pos ? T.VectorKeyframeTrack : T.QuaternionKeyframeTrack)(t.name, t.times as never, t.values as never));
}

function solve(T: Three, inner: THREE.Object3D, bones: Record<string, THREE.Bone>, rest: RestPose, clip: THREE.AnimationClip, k: number, S: Stance, how: "stand" | "knees" | "seat" | "feet"): Made[] | null {
  const SP = ["Spine02", "Spine01", "Spine", "neck"]; // (the rig runs Hips, Spine02, Spine01, Spine, neck)
  const need = ["Hips", ...SP, "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase", "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase"];
  if (need.some((n) => !bones[n] || !rest.get(bones[n]))) return null;
  const V = () => new T.Vector3(), Qn = () => new T.Quaternion();
  const d2r = Math.PI / 180;
  const turn = (x: number, y: number, z: number, a: number) => Qn().setFromAxisAngle(new T.Vector3(x, y, z), a * d2r);
  // the frame above the hips (the armature: centimetres to metres), in the person's own unscaled frame
  const top = new T.Matrix4();
  for (let o: THREE.Object3D | null = bones.Hips.parent; o && o !== inner; o = o.parent) { o.updateMatrix(); top.premultiply(o.matrix); }
  const pA = V(), qA = Qn(), sA = V();
  top.decompose(pA, qA, sA);
  const u = sA.y;
  const rp = (n: string) => rest.get(bones[n])![0], rq = (n: string) => rest.get(bones[n])![1];
  // every curve this reads, else the rest pose
  const it: Record<string, THREE.Interpolant> = {};
  for (const tr of clip.tracks) it[tr.name] = tr.createInterpolant();
  const local = (n: string, t: number) => { const i = it[`${n}.quaternion`]; return i ? Qn().fromArray(i.evaluate(t) as unknown as number[]) : rq(n).clone(); };
  const hipsAt = (t: number) => { const i = it["Hips.position"]; const v = i ? V().fromArray(i.evaluate(t) as unknown as number[]).multiplyScalar(k) : rp("Hips").clone(); return v.multiplyScalar(u).applyQuaternion(qA).add(pA); };
  const step = (p: THREE.Vector3, q: THREE.Quaternion, n: string) => rp(n).clone().multiplyScalar(u).applyQuaternion(q).add(p);

  // the body at rest
  const LEGS = (["Left", "Right"] as const).map((side, i) => {
    const t = `${side}UpLeg`, s = `${side}Leg`, f = `${side}Foot`;
    const h0q = qA.clone().multiply(rq("Hips")), h0 = rp("Hips").clone().multiplyScalar(u).applyQuaternion(qA).add(pA);
    const H = step(h0, h0q, t), qT = h0q.clone().multiply(rq(t)), K = step(H, qT, s), qK = qT.clone().multiply(rq(s)), A = step(K, qK, f), qF = qK.clone().multiply(rq(f)), toe = step(A, qF, `${side}ToeBase`);
    const fw = toe.sub(A); fw.y = 0; fw.normalize();
    return { sg: i ? -1 : 1, t, s, f, toe: `${side}ToeBase`, H, K, A, qT, qK, qF, fw, yaw: Math.atan2(fw.x, fw.z) / d2r, l1: H.distanceTo(K), l2: K.distanceTo(A) };
  });
  const hipW = Math.abs(LEGS[0].H.x - LEGS[1].H.x), size = (LEGS[0].l1 + LEGS[0].l2) / 0.75;
  // a bone turned from where it points at rest (dir, with the foot's front) to where it points now
  const basis = (dir: THREE.Vector3, front: THREE.Vector3) => {
    const z = front.clone().sub(dir.clone().multiplyScalar(front.dot(dir))).normalize();
    return Qn().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(dir, z), dir, z));
  };
  const bent = (l1: number, l2: number, deg: number) => Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(deg * d2r));

  const N = Math.max(8, Math.round(clip.duration * (how === "feet" ? 30 : 15)));
  const times = Float32Array.from({ length: N + 1 }, (_, i) => (i / N) * clip.duration);
  const out: Record<string, Float32Array> = {};
  const write = (n: string, i: number, q: THREE.Quaternion) => { (out[n] ??= new Float32Array((N + 1) * 4)); const a = out[n]; if (i && a[i * 4 - 4] * q.x + a[i * 4 - 3] * q.y + a[i * 4 - 2] * q.z + a[i * 4 - 1] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(a, i * 4); };
  /** The leg from hip joint H to ankle A, its knee towards `front`: thigh and shin turns, and whether it reached. */
  const leg = (i: number, L: (typeof LEGS)[number], H: THREE.Vector3, A: THREE.Vector3, front: THREE.Vector3, qHips: THREE.Quaternion, qF: THREE.Quaternion) => {
    const n = A.clone().sub(H), d = Math.min(n.length(), L.l1 + L.l2 - 1e-4); n.normalize();
    const pole = front.clone().sub(n.clone().multiplyScalar(front.dot(n))).normalize();
    const along = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d);
    const K = H.clone().addScaledVector(n, along).addScaledVector(pole, Math.sqrt(Math.max(0, L.l1 * L.l1 - along * along)));
    const td = K.clone().sub(H).normalize(), sd = A.clone().sub(K).normalize();
    const qT = basis(td, pole).multiply(basis(L.K.clone().sub(L.H).normalize(), L.fw).invert()).multiply(L.qT);
    const qK = basis(sd, pole).multiply(basis(L.A.clone().sub(L.K).normalize(), L.fw).invert()).multiply(L.qK);
    write(L.t, i, qHips.clone().invert().multiply(qT));
    write(L.s, i, qT.clone().invert().multiply(qK));
    write(L.f, i, qK.clone().invert().multiply(qF));
  };

  if (how === "seat") {
    // the feet still, where they are on average, brought in under the knees (measured at the clip's upright part, which every scene holds)
    const mid = Math.round(N * 0.45), V0 = V(), at = LEGS.map(() => V()), F = LEGS.map(() => [] as THREE.Quaternion[]), Hs: [THREE.Vector3, THREE.Quaternion][] = [];
    for (let i = 0; i <= N; i++) {
      const t = times[i], h = hipsAt(t), q = qA.clone().multiply(local("Hips", t));
      Hs.push([h, q]); if (i === mid) V0.copy(h);
      LEGS.forEach((L, s) => { const H = step(h, q, L.t), qT = q.clone().multiply(local(L.t, t)), K = step(H, qT, L.s), qK = qT.multiply(local(L.s, t)); if (i === mid) at[s].copy(step(K, qK, L.f)); F[s].push(qK.multiply(local(L.f, t))); });
    }
    const z = (at[0].z + at[1].z) / 2, y = Math.min(at[0].y, at[1].y);
    const feet = LEGS.map((L, s) => {
      const q0 = F[s][mid], f = step(V(), q0, L.toe);
      return { A: V().set(V0.x + L.sg * SEAT_FOOT.x * hipW, y, z + (s ? 0.01 : -0.01)), q: turn(0, 1, 0, L.sg * SEAT_FOOT.yaw - Math.atan2(f.x, f.z) / d2r).multiply(q0) };
    });
    for (let i = 0; i <= N; i++) LEGS.forEach((L, s) => {
      const [h, q] = Hs[i], H = step(h, q, L.t), A = feet[s].A;
      // the knee straight up from its foot: the plane through the hip, the ankle and the upright
      const up = V().set(0, 1, 0), n = A.clone().sub(H).normalize();
      up.addScaledVector(n, -up.y).normalize();
      leg(i, L, H, A, up, q, feet[s].q);
    });
  } else if (how === "feet") {
    const up = V().set(0, 1, 0), flat = (x: number, from: number, to: number) => { const e = Math.min(1, Math.max(0, (to - x) / (to - from))); return e * e * (3 - 2 * e); };
    const toe0 = LEGS.map((L) => step(L.A, L.qF, L.toe).y);
    for (let i = 0; i <= N; i++) {
      const t = times[i], h = hipsAt(t), q = qA.clone().multiply(local("Hips", t));
      LEGS.forEach((L, s) => {
        const H = step(h, q, L.t), qT = q.clone().multiply(local(L.t, t)), K = step(H, qT, L.s), qK = qT.clone().multiply(local(L.s, t)), A = step(K, qK, L.f), qF = qK.clone().multiply(local(L.f, t));
        // the boot: its roll taken out while the ankle is down (the way it points and its heel lift stay)
        const D = qF.clone().multiply(L.qF.clone().invert()), f = L.fw.clone().applyQuaternion(D), ax = V().crossVectors(up, f).normalize();
        const level = Qn().setFromRotationMatrix(new T.Matrix4().makeBasis(ax, V().crossVectors(f, ax), f)).multiply(Qn().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up, L.fw), up, L.fw)).invert());
        const F = qF.clone().slerp(level.multiply(L.qF), flat(A.y - L.A.y, 0.05 * size, 0.12 * size));
        // the toe cap: flat along the grass while the toes are down, else straight on from the boot
        const g = f.clone(); g.y = 0; g.normalize();
        const lie = turn(0, 1, 0, Math.atan2(g.x, g.z) / d2r - L.yaw).multiply(L.qF).multiply(rq(L.toe)), on = F.clone().multiply(rq(L.toe));
        const toe = on.slerp(lie, flat(step(A, F, L.toe).y - toe0[s], 0.03 * size, 0.08 * size));
        write(L.f, i, qK.clone().invert().multiply(F));
        write(L.toe, i, F.clone().invert().multiply(toe));
      });
    }
  } else if (how === "knees") {
    for (let i = 0; i <= N; i++) {
      const t = times[i], h = hipsAt(t), q = qA.clone().multiply(local("Hips", t));
      for (const L of LEGS) {
        const H = step(h, q, L.t), qT = q.clone().multiply(local(L.t, t)), K = step(H, qT, L.s), qK = qT.clone().multiply(local(L.s, t)), A = step(K, qK, L.f), qF = qK.clone().multiply(local(L.f, t));
        const front = step(A, qF, L.toe).sub(A); front.y = 0; front.normalize();
        leg(i, L, H, A, front, q, qF);
      }
    }
  } else {
    // 1. the clip's own hips and trunk: their average, and how they move about it
    const P: THREE.Vector3[] = [], Q: THREE.Quaternion[] = [], C: THREE.Quaternion[][] = [];
    const mean = V(), mq = new T.Vector4(), front = V(), lean = V(), side = V();
    const fwd = V().set(0, 0, 1);
    const chest0 = SP.slice(0, 3).reduce((q, n) => q.multiply(rq(n)), qA.clone().multiply(rq("Hips")));
    const trunk = (h: THREE.Vector3, qs: THREE.Quaternion[], q: THREE.Quaternion) => { let p = h, w = q; SP.forEach((n, j) => { p = step(p, w, n); w = qs[j]; }); return p.clone().sub(h); };
    for (let i = 0; i <= N; i++) {
      const t = times[i], p = hipsAt(t), q = qA.clone().multiply(local("Hips", t)), c: THREE.Quaternion[] = [];
      SP.reduce((w, n) => { const x = w.clone().multiply(local(n, t)); c.push(x); return x; }, q);
      P.push(p); Q.push(q); C.push(c);
      mean.addScaledVector(p, 1 / (N + 1));
      const s = Q[0].dot(q) < 0 ? -1 : 1; mq.x += q.x * s; mq.y += q.y * s; mq.z += q.z * s; mq.w += q.w * s;
      front.add(fwd.clone().applyQuaternion(c[2].clone().multiply(chest0.clone().invert())));
      side.add(V().set(1, 0, 0).applyQuaternion(c[2].clone().multiply(chest0.clone().invert())));
      lean.add(trunk(p, c, q));
    }
    const qm = Qn().set(mq.x, mq.y, mq.z, mq.w).normalize();
    const chestYaw = Math.atan2(front.x, front.z) / d2r;
    const chestRoll = Math.atan2(side.y, Math.hypot(side.x, side.z)) / d2r;
    lean.applyAxisAngle(V().set(0, 1, 0), -chestYaw * d2r);
    const restQs: THREE.Quaternion[] = []; SP.reduce((w, n) => { const x = w.clone().multiply(rq(n)); restQs.push(x); return x; }, qA.clone().multiply(rq("Hips")));
    const l0 = trunk(rp("Hips").clone().multiplyScalar(u).applyQuaternion(qA).add(pA), restQs, qA.clone().multiply(rq("Hips")));
    const tip = Math.max(0, Math.atan2(lean.z, lean.y) / d2r - Math.atan2(l0.z, l0.y) / d2r - LEAN_MAX);
    // 2. where everything stands
    const feet = LEGS.map((L, i) => { const f = i ? S.R : S.L; return {
      A: V().set(L.sg * f.x * hipW, L.A.y, FEET_Z * size + (f.z - (S.L.z + S.R.z) / 2) * size),
      q: turn(0, 1, 0, L.sg * f.yaw - L.yaw).multiply(L.qF), front: V().set(Math.sin(L.sg * f.yaw * d2r), 0, Math.cos(f.yaw * d2r)),
    }; });
    const pel = turn(0, 1, 0, S.yaw).multiply(turn(0, 0, 1, S.roll)).multiply(qA).multiply(rq("Hips"));
    const chestTo = turn(0, 1, 0, S.chestYaw).multiply(turn(0, 0, 1, S.chestRoll - chestRoll)).multiply(turn(1, 0, 0, -tip)).multiply(turn(0, 1, 0, -chestYaw));
    const headTo = turn(0, 1, 0, S.chestYaw * 0.5 - chestYaw);
    const inv = qm.clone().invert(), topP = Math.max(...P.map((p) => p.y));
    const hp = new Float32Array((N + 1) * 3), id = Qn(), qAi = qA.clone().invert();
    for (let i = 0; i <= N; i++) {
      // the hips: over the feet, with the clip's own sway (a capture that shuffles is calmed)
      const dev = id.clone().slerp(Q[i].clone().multiply(inv), 0.7);
      const q = dev.multiply(pel);
      const p = V();
      const J = LEGS.map((L) => step(p, q, L.t));
      const sway = P[i].clone().sub(mean);
      const calm = (x: number, m: number) => m * Math.tanh(x / m);
      p.x = S.shift * hipW + calm(sway.x * 0.7, 0.014) - (J[0].x + J[1].x) / 2;
      p.z = FEET_Z * size - 0.006 * size + calm(sway.z * 0.7, 0.014) - (J[0].z + J[1].z) / 2;
      // as high as the straighter leg allows, a soft bend kept in it
      p.y = Math.min(...LEGS.map((L, s) => { const dx = J[s].x + p.x - feet[s].A.x, dz = J[s].z + p.z - feet[s].A.z, r = bent(L.l1, L.l2, S.bend); return feet[s].A.y + Math.sqrt(r * r - dx * dx - dz * dz) - J[s].y; })) - 0.4 * Math.min(0.02, topP - P[i].y);
      LEGS.forEach((L, s) => leg(i, L, J[s].add(p), feet[s].A, feet[s].front, q, feet[s].q));
      p.clone().sub(pA).applyQuaternion(qAi).multiplyScalar(1 / (u * k)).toArray(hp, i * 3);
      write("Hips", i, qAi.clone().multiply(q));
      // the back: from the hips' new turn at the bottom to the chest's at the top, the head level
      const low = q.clone().multiply(Q[i].clone().invert());
      let par = q;
      SP.forEach((n, j) => {
        const D = j === 3 ? headTo : low.clone().slerp(chestTo, [0.4, 0.75, 1][j]);
        const w = D.clone().multiply(C[i][j]);
        write(n, i, par.clone().invert().multiply(w));
        par = w;
      });
    }
    const res = Object.entries(out).map(([n, values]) => ({ name: `${n}.quaternion`, times, values })) as Made[];
    res.push({ name: "Hips.position", times, values: hp, pos: true });
    return res;
  }
  return Object.entries(out).map(([n, values]) => ({ name: `${n}.quaternion`, times, values }));
}
