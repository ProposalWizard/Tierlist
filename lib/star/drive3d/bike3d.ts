/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE BIKE (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike"). Made in code, no file: a plain
 * low-poly town bike in the house look (flat colours, a few chunky tubes): frame, forks and bars, two spoked
 * wheels, cranks and pedals, a saddle, mudguards. About 1,900 triangles in 5 draws (the frame; the front
 * fork and bars, which steer; each wheel, which spins; the cranks, which turn only while you pedal).
 *
 * THE RIDER is the shared person (people3d.ts), never resized: sat on the saddle, leant forward, hands on
 * the grips, feet on the pedals, legs going round with the cranks. His joints are set directly each frame
 * (two-bone IK for each arm and leg from his own standing pose), so nothing depends on a clip. Sizes are
 * for the 1.8 m body: saddle 0.93 m, bars 1.03 m, cranks 0.17 m. Checked by eye at eight crank angles for
 * limbs through the bike or each other (RUL-3D-005): see docs/plans/walk-bike-shots/.
 *
 * Frame of the bike: +z forward, +x left, y up, the origin on the ground under the middle.
 */
import type { Person3D } from "../people3d";

export const BIKE_GEO = {
  wheelR: 0.34, rearZ: -0.52, frontZ: 0.53,
  bb: [0.29, -0.06] as [number, number],          // bottom bracket: y, z
  crank: 0.17, pedalX: 0.135,
  saddle: [0.93, -0.3] as [number, number],       // top of the saddle: y, z
  headTop: [1.0, 0.31] as [number, number],
  bars: [1.03, 0.34, 0.25] as [number, number, number], // y, z, half width (the grips)
};

export interface BikeRig {
  root: any;       // position + yaw
  leanG: any;      // lean about the ground line
  steerG: any;     // the fork and bars
  bars: any;       // the fork's own frame (the grips are placed in it)
  front: any; rear: any; crank: any;
  /** Set it from the mover (onFoot.ts Bike): steer angle, lean, metres rolled, crank angle. */
  set: (o: { x: number; z: number; yaw: number; steer: number; lean: number; rolled: number; crank: number }) => void;
  /** Parked: on its stand, leant a little to the left. */
  park: (x: number, z: number, yaw: number) => void;
  triangles: number;
}

/** A tube between two points (6 sides). */
function tube(T: any, a: number[], b: number[], r: number, col: any, sides = 6) {
  const va = new T.Vector3(...a), vb = new T.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new T.CylinderGeometry(r, r, len, sides, 1).toNonIndexed();
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  tint(T, g, col);
  return g;
}
function box(T: any, w: number, h: number, d: number, at: number[], col: any, rx = 0) {
  const g = new T.BoxGeometry(w, h, d).toNonIndexed();
  if (rx) g.rotateX(rx);
  g.translate(at[0], at[1], at[2]);
  tint(T, g, col);
  return g;
}
function tint(T: any, g: any, col: any) {
  const c = new T.Color(col), n = g.getAttribute("position").count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  g.deleteAttribute("uv");
}

/** The shared pieces (geometry and one material): made once, every bike reuses them. */
export function bikeParts(T: any, merge: (gs: any[]) => any, frameCol = "#c8102e") {
  const G = BIKE_GEO;
  const DARK = "#1c1d21", STEEL = "#b9bcc2", TYRE = "#15161a", SADDLE = "#3a2a20";
  // a wheel in its own frame (axle along x, at the origin)
  const wheel = (() => {
    const gs: any[] = [];
    const tyre = new T.TorusGeometry(G.wheelR - 0.03, 0.03, 6, 20).toNonIndexed(); tyre.rotateY(Math.PI / 2); tint(T, tyre, TYRE); gs.push(tyre);
    const rim = new T.TorusGeometry(G.wheelR - 0.065, 0.012, 4, 20).toNonIndexed(); rim.rotateY(Math.PI / 2); tint(T, rim, STEEL); gs.push(rim);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; gs.push(tube(T, [0, 0, 0], [0, Math.cos(a) * (G.wheelR - 0.07), Math.sin(a) * (G.wheelR - 0.07)], 0.006, STEEL, 3)); }
    gs.push(tube(T, [-0.05, 0, 0], [0.05, 0, 0], 0.028, DARK, 6));
    return merge(gs);
  })();
  const seatTop = [0, G.saddle[0] - 0.05, G.saddle[1]], bb = [0, G.bb[0], G.bb[1]], headTop = [0, G.headTop[0], G.headTop[1]], headLow = [0, 0.74, 0.37], rear = [0, G.wheelR, G.rearZ];
  const frame = (() => {
    const gs: any[] = [];
    gs.push(tube(T, bb, seatTop, 0.022, frameCol));                         // seat tube
    gs.push(tube(T, [0, 0.82, -0.26], headTop.map((v, i) => (i === 1 ? v - 0.06 : v)), 0.02, frameCol)); // top tube
    gs.push(tube(T, bb, headLow, 0.026, frameCol));                         // down tube
    gs.push(tube(T, headLow, headTop, 0.027, frameCol));                    // head tube
    for (const sx of [-0.06, 0.06]) {
      gs.push(tube(T, [sx * 0.6, bb[1], bb[2]], [sx, rear[1], rear[2]], 0.012, frameCol, 4));   // chain stays
      gs.push(tube(T, [sx * 0.5, 0.8, -0.27], [sx, rear[1], rear[2]], 0.011, frameCol, 4));     // seat stays
    }
    gs.push(box(T, 0.15, 0.05, 0.27, [0, G.saddle[0] - 0.025, G.saddle[1] + 0.01], SADDLE));     // the saddle
    gs.push(box(T, 0.07, 0.012, 0.42, [0, G.wheelR * 2 + 0.035, G.rearZ - 0.02], DARK, 0.12));    // rear mudguard
    gs.push(tube(T, [0.07, bb[1] - 0.02, bb[2] - 0.05], [0.19, 0.02, -0.2], 0.008, STEEL, 4));    // the stand
    gs.push(tube(T, [-0.08, bb[1], bb[2]], [0.08, bb[1], bb[2]], 0.035, DARK, 6));                // bottom bracket
    return merge(gs);
  })();
  // the fork and bars, in the steering frame (origin on the head tube's top)
  const fork = (() => {
    const gs: any[] = [];
    const o = headTop;
    const rel = (p: number[]) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
    for (const sx of [-0.055, 0.055]) gs.push(tube(T, rel([sx, 0.76, 0.37]), rel([sx, G.wheelR, G.frontZ]), 0.014, DARK, 4));
    gs.push(tube(T, rel([-0.06, 0.76, 0.37]), rel([0.06, 0.76, 0.37]), 0.016, DARK, 4));
    gs.push(tube(T, rel(headTop), rel([0, G.bars[0], G.bars[1]]), 0.016, STEEL, 5));               // the stem
    gs.push(tube(T, rel([-G.bars[2] - 0.05, G.bars[0], G.bars[1]]), rel([G.bars[2] + 0.05, G.bars[0], G.bars[1]]), 0.014, STEEL, 5)); // the bars
    for (const sx of [-1, 1]) gs.push(tube(T, rel([sx * (G.bars[2] - 0.05), G.bars[0], G.bars[1]]), rel([sx * (G.bars[2] + 0.06), G.bars[0], G.bars[1]]), 0.02, DARK, 6)); // grips
    gs.push(box(T, 0.07, 0.012, 0.3, rel([0, G.wheelR * 2 + 0.03, G.frontZ - 0.05]), DARK, -0.25)); // front mudguard
    return merge(gs);
  })();
  // the cranks, in their own frame (the bottom bracket at the origin; this pedal up, that pedal down)
  const crank = (() => {
    const gs: any[] = [];
    for (const [sx, sy] of [[1, 1], [-1, -1]]) {
      gs.push(tube(T, [sx * 0.085, 0, 0], [sx * 0.085, sy * G.crank, 0], 0.011, STEEL, 4));
      gs.push(box(T, 0.1, 0.022, 0.07, [sx * G.pedalX, sy * G.crank, 0], DARK));
    }
    const ring = new T.CylinderGeometry(0.085, 0.085, 0.008, 12).toNonIndexed(); ring.rotateZ(Math.PI / 2); ring.translate(-0.07, 0, 0); tint(T, ring, STEEL); gs.push(ring);
    return merge(gs);
  })();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  const tri = (g: any) => g.getAttribute("position").count / 3;
  return { wheel, frame, fork, crank, mat, triangles: tri(wheel) * 2 + tri(frame) + tri(fork) + tri(crank) };
}

export function makeBike(T: any, parts: ReturnType<typeof bikeParts>, shadows = false): BikeRig {
  const G = BIKE_GEO;
  const root = new T.Group(); root.name = "bike";
  const leanG = new T.Group(); root.add(leanG);
  const mesh = (g: any) => { const m = new T.Mesh(g, parts.mat); m.castShadow = shadows; return m; };
  leanG.add(mesh(parts.frame));
  const rear = mesh(parts.wheel); rear.position.set(0, G.wheelR, G.rearZ); leanG.add(rear);
  const crank = mesh(parts.crank); crank.position.set(0, G.bb[0], G.bb[1]); leanG.add(crank);
  // the steering axis leans back a little (the head tube's own line)
  const steerTilt = new T.Group(); steerTilt.position.set(0, G.headTop[0], G.headTop[1]); steerTilt.rotation.x = -Math.atan2(0.37 - G.headTop[1], G.headTop[0] - 0.74); leanG.add(steerTilt);
  const steerG = new T.Group(); steerTilt.add(steerG);
  const un = new T.Group(); un.rotation.x = -steerTilt.rotation.x; steerG.add(un);
  un.add(mesh(parts.fork));
  const front = mesh(parts.wheel); front.position.set(0, G.wheelR - G.headTop[0], G.frontZ - G.headTop[1]); un.add(front);
  return {
    root, leanG, steerG, bars: un, front, rear, crank, triangles: parts.triangles,
    set(o) {
      root.position.set(o.x, 0, o.z); root.rotation.y = o.yaw;
      leanG.rotation.z = -o.lean;
      steerG.rotation.y = o.steer;
      front.rotation.x = rear.rotation.x = o.rolled / G.wheelR;
      crank.rotation.x = o.crank;
    },
    park(x, z, yaw) { root.position.set(x, 0, z); root.rotation.y = yaw; leanG.rotation.z = -0.13; steerG.rotation.y = 0.35; },
  };
}

// ───────────────────────── the rider ─────────────────────────

/** A person's standing pose, kept so the rider (and anything else that sets joints) always starts from it. */
export interface BasePose { q: Map<any, any>; p: Map<any, any>; hipsY: number; hipsZ: number; footRel: Record<"Left" | "Right", any>; }

export function captureBase(T: any, p: Person3D): BasePose {
  p.root.updateMatrixWorld(true);
  const q = new Map<any, any>(), pos = new Map<any, any>();
  for (const b of Object.values(p.bones)) { q.set(b, b.quaternion.clone()); pos.set(b, b.position.clone()); }
  const inv = p.root.getWorldQuaternion(new T.Quaternion()).invert();
  const h = p.root.worldToLocal(p.bones.Hips.getWorldPosition(new T.Vector3()));
  const rel = (b: any) => (b ? inv.clone().multiply(b.getWorldQuaternion(new T.Quaternion())) : new T.Quaternion());
  return { q, p: pos, hipsY: h.y, hipsZ: h.z, footRel: { Left: rel(p.bones.LeftFoot), Right: rel(p.bones.RightFoot) } };
}
export function restoreBase(p: Person3D, base: BasePose) {
  base.q.forEach((q, b) => b.quaternion.copy(q));
  base.p.forEach((v, b) => b.position.copy(v));
}

/** Turn a bone by a rotation given in world space. */
export function rotWorld(T: any, bone: any, dWorld: any, tmp = { p: new T.Quaternion(), q: new T.Quaternion() }) {
  bone.parent.getWorldQuaternion(tmp.p);
  tmp.q.copy(tmp.p).invert().multiply(dWorld).multiply(tmp.p).multiply(bone.quaternion);
  bone.quaternion.copy(tmp.q);
  bone.updateMatrixWorld(true);
}

/**
 * Two-bone IK in world space: `end` (the wrist or ankle) to `target`, the middle joint (elbow or knee) pushed
 * towards `pole`. The least turn from the pose the limb is in, so toes and palms keep facing the way they did.
 */
export function ik2(T: any, upper: any, lower: any, end: any, target: any, pole: any) {
  if (!upper || !lower || !end) return;
  const a = upper.getWorldPosition(new T.Vector3()), b = lower.getWorldPosition(new T.Vector3()), c = end.getWorldPosition(new T.Vector3());
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  const at = target.clone().sub(a);
  const d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 1e-3, at.length()));
  const dir = at.normalize();
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1);
  perp.normalize();
  const mid = a.clone().add(dir.clone().multiplyScalar(l1 * cosA)).add(perp.multiplyScalar(l1 * Math.sqrt(1 - cosA * cosA)));
  rotWorld(T, upper, new T.Quaternion().setFromUnitVectors(b.sub(a).normalize(), mid.clone().sub(a).normalize()));
  lower.getWorldPosition(b); end.getWorldPosition(c);
  const want = a.clone().add(dir.multiplyScalar(d));
  rotWorld(T, lower, new T.Quaternion().setFromUnitVectors(c.sub(b).normalize(), want.sub(b).normalize()));
}

/**
 * Sit this person on this bike and pose him for the cranks' angle now. Call every frame while he rides (after
 * the bike's `set`). `lookYaw`: his head turns a little into the corner.
 */
export function poseRider(T: any, p: Person3D, base: BasePose, bike: BikeRig, crank: number, lookYaw = 0) {
  const G = BIKE_GEO, B = p.bones;
  restoreBase(p, base);
  bike.root.updateMatrixWorld(true);
  const L = bike.leanG;
  // his feet's root so that his hips land just above the saddle
  const seat = new T.Vector3(0, G.saddle[0] + 0.095 - base.hipsY, G.saddle[1] - 0.05 - base.hipsZ);
  p.root.position.copy(L.localToWorld(seat));
  L.getWorldQuaternion(p.root.quaternion);
  p.root.updateMatrixWorld(true);
  const wq = p.root.quaternion;
  const axisX = new T.Vector3(1, 0, 0).applyQuaternion(wq), axisY = new T.Vector3(0, 1, 0).applyQuaternion(wq);
  const about = (bone: any, axis: any, rad: number) => { if (bone) rotWorld(T, bone, new T.Quaternion().setFromAxisAngle(axis, rad)); };
  // leant forward from the hips, the head held up to look down the road
  about(B.Hips, axisX, 0.2); about(B.Spine, axisX, 0.2); about(B.Spine1, axisX, 0.14); about(B.Spine2, axisX, 0.08);
  about(B.Neck, axisX, -0.2); about(B.Head, axisX, -0.24);
  about(B.Head, axisY, Math.max(-0.5, Math.min(0.5, lookYaw)));
  // the hips went forward with the lean: put them back over the saddle
  if (B.Hips) {
    const now = B.Hips.getWorldPosition(new T.Vector3());
    const want = L.localToWorld(new T.Vector3(0, G.saddle[0] + 0.095, G.saddle[1] - 0.05));
    p.root.position.add(want.sub(now)); p.root.updateMatrixWorld(true);
  }
  const fwd = new T.Vector3(0, 0, 1).applyQuaternion(wq), up = axisY, left = axisX;
  // legs: each ankle over its pedal (the ball of the foot on the axle), the knee forward and a touch out
  for (const [side, sx, ph] of [["Left", 1, 0], ["Right", -1, Math.PI]] as const) {
    const a = crank + ph;
    const pedal = new T.Vector3(sx * G.pedalX, G.bb[0] + Math.cos(a) * G.crank, G.bb[1] + Math.sin(a) * G.crank);
    const ankle = L.localToWorld(pedal.add(new T.Vector3(0, 0.085, -0.07)));
    const pole = fwd.clone().multiplyScalar(1).add(up.clone().multiplyScalar(0.25)).add(left.clone().multiplyScalar(sx * 0.1));
    ik2(T, B[`${side}UpLeg`], B[`${side}Leg`], B[`${side}Foot`], ankle, pole);
    const foot = B[`${side}Foot`];
    if (foot) {
      // flat on the pedal, toes forward (a little toe-down at the bottom of the stroke)
      const want = wq.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.1 + 0.12 * (1 - Math.cos(a)) / 2)).multiply(base.footRel[side]);
      foot.quaternion.copy(foot.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(want));
      foot.updateMatrixWorld(true);
    }
  }
  // arms: each wrist on its grip, the elbow down and out
  for (const [side, sx] of [["Left", 1], ["Right", -1]] as const) {
    const grip = bike.bars.localToWorld(new T.Vector3(sx * G.bars[2], G.bars[0] - G.headTop[0] - 0.02, G.bars[1] - G.headTop[1] - 0.035));
    const pole = up.clone().multiplyScalar(-1).add(left.clone().multiplyScalar(sx * 0.7)).add(fwd.clone().multiplyScalar(-0.3));
    ik2(T, B[`${side}Arm`], B[`${side}ForeArm`], B[`${side}Hand`], grip, pole);
  }
}
