/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KARTING — THE DRIVERS (3 Dec 2026; Harry: "the people in karting suck"). Each kart's driver is the game's
 * own person (people3d.ts makePerson3d, the same loaders the story places use), sat in the kart: hips in the
 * seat, knees bent up, feet at the pedals, hands on the wheel, a full-face helmet in his colour.
 *
 * No clip sits a man in a kart (the sit clips are chair sits: knees square, feet under him), so he is POSED
 * once, from the bind pose: the trunk leant back, then each leg and arm reached to its target with a two-bone
 * reach (hip → knee → foot at the pedal, shoulder → elbow → hand on the rim). Nothing plays afterwards: a
 * driver costs his draws and nothing per frame. His size is never changed (RUL-3D-006: the kart is built
 * round a 1.8 m man, ./scene3d.ts KART). The targets keep every part clear of the others and of the kart
 * (RUL-3D-005): knees either side of the steering column, hands on the rim outside the knees, feet apart.
 *
 * Far karts draw the coarse body (world3d/farBodies.ts). No shadows of their own (the kart's blob).
 */
import type { Driver } from "./sim";
import { loadPeople3d, makePerson3d, dressPerson3d, relaxHands, poseRest, toonHeadsFor, type Person3D } from "../people3d";
import { people3dLook } from "../look3d";
import { withMeshopt } from "../three3d/meshopt";
import { toonSkinFor, toonHairFor } from "../style3d/toon/bodies";
import { farBodies, type FarBodies } from "../world3d/farBodies";

/** Where a driver's body goes, in the kart's own frame (metres; +z the way it drives, +y up). */
export interface KartSeat {
  /** The hip joints' middle. */
  hips: [number, number, number];
  /** How far the trunk leans back (degrees). */
  lean: number;
  /** The ankles: half the gap between them, height, how far forward. */
  feet: [number, number, number];
  /** The wrists on the wheel's rim: half the gap, height, how far forward. */
  hands: [number, number, number];
}

/** Turn a bone by a rotation given in the world's frame. */
function turnWorld(T: any, bone: any, q: any) {
  const pq = new T.Quaternion(); bone.parent.getWorldQuaternion(pq);
  bone.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  bone.updateMatrixWorld(true);
}
const wpos = (T: any, b: any) => { const v = new T.Vector3(); b.getWorldPosition(v); return v; };

/**
 * A two-bone reach: turn `upper` and `lower` so `end` lands on `target`, the middle joint towards `pole`.
 * Out of reach: the limb goes straight at the target (callers keep targets inside reach).
 */
export function reachTwoBone(T: any, upper: any, lower: any, end: any, target: any, pole: any) {
  for (let pass = 0; pass < 3; pass++) {
    let a = wpos(T, upper), b = wpos(T, lower), c = wpos(T, end);
    const la = a.distanceTo(b), lb = b.distanceTo(c);
    const d = Math.min(la + lb - 1e-3, Math.max(Math.abs(la - lb) + 1e-3, a.distanceTo(target)));
    // 1. the middle joint's angle
    const want = Math.acos(Math.min(1, Math.max(-1, (la * la + lb * lb - d * d) / (2 * la * lb))));
    const ba = a.clone().sub(b).normalize(), bc = c.clone().sub(b).normalize();
    const now = Math.acos(Math.min(1, Math.max(-1, ba.dot(bc))));
    let axis = new T.Vector3().crossVectors(ba, bc);
    if (axis.lengthSq() < 1e-6) axis = new T.Vector3().crossVectors(c.clone().sub(a), pole.clone().sub(a));
    if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0);
    turnWorld(T, lower, new T.Quaternion().setFromAxisAngle(axis.normalize(), want - now));
    // 2. the end onto the line to the target
    c = wpos(T, end);
    turnWorld(T, upper, new T.Quaternion().setFromUnitVectors(c.clone().sub(a).normalize(), target.clone().sub(a).normalize()));
    // 3. the middle joint swung round that line towards the pole
    b = wpos(T, lower);
    const line = target.clone().sub(a).normalize();
    const flat = (v: any) => v.clone().sub(line.clone().multiplyScalar(v.dot(line)));
    const fb = flat(b.clone().sub(a)), fp = flat(pole.clone().sub(a));
    if (fb.lengthSq() > 1e-8 && fp.lengthSq() > 1e-8) {
      fb.normalize(); fp.normalize();
      const ang = Math.atan2(new T.Vector3().crossVectors(fb, fp).dot(line), fb.dot(fp));
      turnWorld(T, upper, new T.Quaternion().setFromAxisAngle(line, ang));
    }
  }
}

/** Sit a person in a kart (the kart's group must be at the origin, unturned, while this runs). */
export function seatInKart(T: any, p: Person3D, seat: KartSeat) {
  const B = p.bones, X = new T.Vector3(1, 0, 0);
  poseRest(p);
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
  p.root.updateMatrixWorld(true);
  // the trunk back against the seat; the neck brings the eyes back to the track
  turnWorld(T, B.Hips, new T.Quaternion().setFromAxisAngle(X, (-seat.lean * Math.PI) / 180));
  if (B.neck) turnWorld(T, B.neck, new T.Quaternion().setFromAxisAngle(X, (seat.lean * 0.55 * Math.PI) / 180));
  if (B.Head) turnWorld(T, B.Head, new T.Quaternion().setFromAxisAngle(X, (seat.lean * 0.3 * Math.PI) / 180));
  // the hips into the seat (the middle of the two hip joints)
  const hipMid = wpos(T, B.LeftUpLeg).add(wpos(T, B.RightUpLeg)).multiplyScalar(0.5);
  p.root.position.set(seat.hips[0] - hipMid.x, seat.hips[1] - hipMid.y, seat.hips[2] - hipMid.z);
  p.root.updateMatrixWorld(true);
  const hz = seat.hips[2];
  for (const [side, s] of [["Left", 1], ["Right", -1]] as [string, number][]) {
    const hipX = wpos(T, B[`${side}UpLeg`]).x;
    // knees up and a little out (either side of the column)
    reachTwoBone(T, B[`${side}UpLeg`], B[`${side}Leg`], B[`${side}Foot`], new T.Vector3(Math.sign(hipX || s) * seat.feet[0], seat.feet[1], seat.feet[2]), new T.Vector3(Math.sign(hipX || s) * (seat.feet[0] + 0.12), 3, hz + 0.45));
    // toes up off the pedal line (the foot came round with the shin)
    turnWorld(T, B[`${side}Foot`], new T.Quaternion().setFromAxisAngle(X, (-38 * Math.PI) / 180));
    const shX = wpos(T, B[`${side}Arm`]).x;
    // elbows down and out
    reachTwoBone(T, B[`${side}Arm`], B[`${side}ForeArm`], B[`${side}Hand`], new T.Vector3(Math.sign(shX || s) * seat.hands[0], seat.hands[1], seat.hands[2]), new T.Vector3(Math.sign(shX || s) * 0.75, -0.4, hz - 0.1));
  }
  p.root.updateMatrixWorld(true);
}

/**
 * Where his head really is, as posed: the box round every point the Head joint moves at least half of (the
 * skull, the face and the jaw down to the chin), along the skull's own up, forward and across. (The first
 * try took only the points the Head moves fully: that misses the jaw, and the helmet sat on top of his head
 * like a cap with his face out underneath.)
 */
function measureHead(T: any, p: Person3D, up: any, fwd: any) {
  const body: any = p.body, g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const hi = body.skeleton.bones.indexOf(p.bones.Head);
  const side = new T.Vector3().crossVectors(up, fwd).normalize();
  const v = new T.Vector3();
  const lo = [Infinity, Infinity, Infinity], top = [-Infinity, -Infinity, -Infinity];
  let n = 0;
  for (let i = 0; i < g.attributes.position.count; i++) {
    let w = 0;
    for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === hi) w += sw.getComponent(i, c);
    if (w < 0.5) continue;
    body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld);
    const a = [v.dot(side), v.dot(up), v.dot(fwd)];
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[k]); top[k] = Math.max(top[k], a[k]); }
    n++;
  }
  return n > 50 ? { mid: lo.map((x, k) => (x + top[k]) / 2), half: lo.map((x, k) => (top[k] - x) / 2), side } : null;
}

/** A full-face helmet round his head (after he is posed): the shell in his colour, a dark visor, a stripe. */
export function addHelmet(T: any, p: Person3D, colour: string, mats: Map<string, any>) {
  const head = p.bones.Head;
  if (!head) return null;
  p.root.updateMatrixWorld(true);
  const hp = wpos(T, head);
  const m = new T.Matrix4().extractRotation(head.matrixWorld);
  // the head bone's own up and forward (the skull's, as he is posed: his chin is a little down)
  const up = new T.Vector3(0, 1, 0).applyMatrix4(m).normalize();
  if (up.y < 0.3) up.set(0, 1, 0);
  const fwd = new T.Vector3(0, 0, 1).applyMatrix4(m);
  fwd.addScaledVector(up, -fwd.dot(up)).normalize();
  if (fwd.z < 0.3) fwd.set(0, 0, 1).addScaledVector(up, -up.z).normalize();
  const g = new T.Group();
  const mat = (key: string, make: () => any) => { let x = mats.get(key); if (!x) { x = make(); mats.set(key, x); } return x; };
  // the shell is a unit ball stretched round his measured head, 2.5 cm clear all round (a real helmet: about
  // 30 cm across, 30 tall, 34 front to back on a grown man; never smaller than his head, never through his face)
  const h = measureHead(T, p, up, fwd);
  const CLEAR = 0.025;
  const half = h ? h.half.map((x) => x + CLEAR) : [0.15, 0.16, 0.17];
  // a ball round a box must reach its corners: 1.25 x the half sizes keeps the cheeks and the crown inside
  const sx = Math.max(0.14, half[0] * 1.25), sy = Math.max(0.15, half[1] * 1.18), sz = Math.max(0.16, half[2] * 1.22);
  const shell = new T.Mesh(new T.SphereGeometry(1, 18, 14), mat(`shell:${colour}`, () => new T.MeshStandardMaterial({ color: colour, roughness: 0.32, metalness: 0.05 })));
  shell.scale.set(sx, sy, sz);
  // the visor: a dark band across the front (three's sphere: +z is phi 90°), at his eyes (a little above the head's middle)
  const visor = new T.Mesh(new T.SphereGeometry(1.012, 18, 6, Math.PI / 2 - 1.05, 2.1, 1.05, 0.48), mat("visor", () => new T.MeshStandardMaterial({ color: "#0e1318", roughness: 0.18, metalness: 0.4 })));
  visor.scale.copy(shell.scale);
  // a stripe over the top, front to back
  const stripe = new T.Mesh(new T.SphereGeometry(1.008, 6, 12, Math.PI / 2 - 0.14, 0.28, 0.0, 1.0), mat("stripe", () => new T.MeshStandardMaterial({ color: "#16181c", roughness: 0.4 })));
  stripe.scale.copy(shell.scale);
  const stripeB = new T.Mesh(new T.SphereGeometry(1.008, 6, 12, -Math.PI / 2 - 0.14, 0.28, 0.0, 2.0), stripe.material);
  stripeB.scale.copy(shell.scale);
  g.add(shell, visor, stripe, stripeB);
  for (const x of [shell, visor, stripe, stripeB]) x.userData.helmet = true;
  // centred on his head (the middle of the measured box)
  const c = new T.Vector3();
  if (h) c.addScaledVector(h.side, h.mid[0]).addScaledVector(up, h.mid[1]).addScaledVector(fwd, h.mid[2]);
  else c.copy(hp).addScaledVector(up, 0.1).addScaledVector(fwd, 0.03);
  g.position.copy(p.root.worldToLocal(c));
  g.quaternion.copy(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up, fwd).normalize(), up, fwd)));
  p.root.add(g);
  return g;
}

export interface KartCrew {
  /** The driver's body, sat and helmeted, to add to his kart's group (which must still be at the origin). */
  seat(d: Driver, seat: KartSeat): any;
  /** Far karts draw the coarse body: call once every driver is in the scene, then update(camera) each frame. */
  far(where: (d: Driver) => [number, number], farM: number): FarBodies;
  dispose(): void;
}

/** Load the people files the drivers need (once) and hand back the maker. */
export async function loadKartCrew(T: any, drivers: Driver[], o: { outline: number }): Promise<KartCrew> {
  const [{ GLTFLoader }, SK] = await Promise.all([
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/utils/SkeletonUtils.js") as Promise<any>,
  ]);
  const loader = new GLTFLoader();
  await withMeshopt(loader);
  const who = (d: Driver) => (d.you ? { you: true } : { who: `kart-${d.id}` });
  const heads = toonHeadsFor(drivers.map(who));
  const [charG, animG] = await Promise.all([loadPeople3d(loader, "player", people3dLook(), heads), loadPeople3d(loader, "anims", people3dLook())]);
  const mats = new Map<string, any>();
  const made: { d: Driver; p: Person3D }[] = [];
  const shade = (hex: string, k: number) => { const n = parseInt(hex.replace("#", ""), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`; };
  return {
    seat(d, seat) {
      const p = makePerson3d(T, SK, charG, animG, { outline: o.outline, castShadow: false, ...who(d) });
      // a race suit in his colour: the suit mode's long sleeves and trousers on a kit body, dark gloves-and-boots
      const suit = shade(d.colour, 0.82);
      dressPerson3d(T, p, {
        skin: d.you ? "#c68642" : toonSkinFor(`kart-${d.id}`), hair: d.you ? "#2b1b12" : toonHairFor(`kart-${d.id}`),
        suit: { coat: suit, trousers: suit, shirt: suit, tie: suit, shoes: "#1b1c1f" },
        // the helmet covers his head: no hair to poke through it
        hairCut: { scalp: 1, beard: 1 },
        accessories: [{ slot: "hands", color: "#1b1c1f" }],
      } as any);
      relaxHands(T, p);
      p.mixer.stopAllAction();
      seatInKart(T, p, seat);
      addHelmet(T, p, d.helmet, mats);
      p.body.frustumCulled = false;
      made.push({ d, p });
      if (typeof window !== "undefined") (window as any).__kartMade = made; // read by scripts/people-options.mjs eval (checks)
      return p.root;
    },
    far(where, farM) { return farBodies(T, made.map(({ d, p }) => ({ root: p.root, where: () => where(d) })), { far: farM, cellOfHeight: 32 }); },
    dispose() { mats.forEach((m) => m.dispose?.()); for (const { p } of made) p.mixer.stopAllAction(); },
  };
}
