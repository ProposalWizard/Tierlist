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
import { attachToPerson, M, type Attached } from "../style3d/fit/attach";
import { cageRadius, type HeadFit } from "../style3d/fit/measure";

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
 * A full-face helmet round his head: the shell in his colour, a dark visor, a stripe (docs/plans/ACCESSORY_FIT.md).
 * Shaped from his head's measured cage (style3d/fit: skull, face, jaw and chin, in the body file's own space),
 * 2 cm clear of it everywhere, straight down at the back and sides past the jaw like a real helmet, open
 * underneath. Carried like the skin under it (the skull's bones at the top, the jaw's at the chin), so it can be
 * put on before or after he is posed. (Before: a ball stretched round a box measured off the posed head; the jaw,
 * which the files carry on the neck, came out through its chin, and it stood off the skull like a bubble.)
 * Returns the worn helmet (its skinned meshes and remove()), or null.
 */
export function addHelmet(T: any, p: Person3D, colour: string, mats: Map<string, any>): Attached | null {
  const mat = (key: string, make: () => any) => { let x = mats.get(key); if (!x) { x = make(); mats.set(key, x); } return x; };
  const worn = attachToPerson(T, p, ({ fit }) => helmetShape(T, fit.head, {
    shell: mat(`shell:${colour}`, () => new T.MeshStandardMaterial({ color: colour, roughness: 0.32, metalness: 0.05 })),
    visor: mat("visor", () => new T.MeshStandardMaterial({ color: "#0e1318", roughness: 0.18, metalness: 0.4 })),
    stripe: mat("stripe", () => new T.MeshStandardMaterial({ color: "#16181c", roughness: 0.4 })),
  }), "head", "aroundHead", { name: "Helmet" });
  for (const m of worn?.meshes ?? []) m.userData.helmet = true;
  return worn;
}

/** The helmet's three parts, in the body's bind space, from the head's fit (metres). */
export function helmetShape(T: any, h: HeadFit, mats: { shell: any; visor: any; stripe: any }) {
  const CLEAR = 0.02, THICK = 0.006;
  const c = M(h.c), chinY = h.chin[1] / 1000, eyeY = h.eye[1] / 1000, browY = h.brow[1] / 1000, noseY = h.nose[1] / 1000;
  // the bottom edge: under the chin in front, rising a little behind (the back of the skull, clear of the neck)
  const cutY = (az: number) => chinY - 0.012 + (1 - Math.cos(az)) * 0.03;
  /** The outer profile along an azimuth: [height, horizontal radius] from the crown down, the cage + CLEAR along
   *  its own direction, never tucking in under the head's widest (a helmet goes straight down). */
  const profile = (az: number): [number, number][] => {
    const out: [number, number][] = [];
    let widest = 0;
    for (let el = 90; el >= -70; el -= 2.5) {
      const e = (el * Math.PI) / 180;
      const r = cageRadius(h, Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)) + CLEAR;
      let hr = r * Math.cos(e);
      const y = c[1] + r * Math.sin(e);
      widest = Math.max(widest, hr);
      if (el < 0) hr = Math.max(hr, widest * (0.95 + Math.sin(e) * 0.12));
      if (out.length && y >= out[out.length - 1][0]) continue;
      out.push([y, hr]);
    }
    return out;
  };
  const NA = 40, PRO: [number, number][][] = [];
  for (let a = 0; a < NA; a++) PRO.push(profile((a / NA) * Math.PI * 2));
  const hrAt = (a: number, y: number) => {
    const pr = PRO[((Math.round(a) % NA) + NA) % NA];
    if (y >= pr[0][0]) return 0;
    for (let k = 1; k < pr.length; k++) if (y >= pr[k][0]) { const t = (pr[k - 1][0] - y) / (pr[k - 1][0] - pr[k][0]); return pr[k - 1][1] + (pr[k][1] - pr[k - 1][1]) * t; }
    return pr[pr.length - 1][1];
  };
  // across the azimuths: each the largest of itself and its neighbours, then smoothed (no dents between cells)
  const hr = (a: number, y: number) => {
    const a0 = Math.floor(a), t = a - a0;
    const at = (k: number) => { let m = 0; for (let o = -2; o <= 2; o++) m += Math.max(hrAt(k + o - 1, y), hrAt(k + o, y), hrAt(k + o + 1, y)); return m / 5; };
    return at(a0) * (1 - t) + at(a0 + 1) * t;
  };
  const top = Math.max(...PRO.map((p) => p[0][0]));
  /** A patch of the surface: azimuth cells a0..a1, rows from y1 (top) down to y0(az), `off` out from the shell. */
  const patch = (a0: number, a1: number, rows: number, y1: number, y0: (az: number) => number, off: number, inward = false, dense = 1) => {
    const pos: number[] = [], ind: number[] = [];
    const na = Math.round(Math.abs(a1 - a0) * 2) + 1;
    for (let r = 0; r <= rows; r++) for (let i = 0; i < na; i++) {
      const a = a0 + ((a1 - a0) * i) / (na - 1), az = (a / NA) * Math.PI * 2;
      const yb = y0(az), y = y1 + (yb - y1) * Math.pow(r / rows, dense);
      const R = Math.max(0, hr(a, y) + off);
      pos.push(c[0] + Math.sin(az) * R, y, c[2] + Math.cos(az) * R);
    }
    for (let r = 0; r < rows; r++) for (let i = 0; i < na - 1; i++) {
      const A = r * na + i, B = A + 1, C = A + na, D = C + 1;
      if (inward) ind.push(A, B, D, A, D, C); else ind.push(A, D, B, A, C, D);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return g;
  };
  const shell = new T.Group();
  shell.add(new T.Mesh(patch(0, NA, 36, top, cutY, 0, false, 1.7), mats.shell));
  shell.add(new T.Mesh(patch(0, NA, 36, top - THICK, cutY, -THICK, true, 1.7), mats.shell));
  // the rim: the bottom edge joining outside to inside
  const rim: number[] = [];
  const edge = (a: number, off: number) => { const az = (a / NA) * Math.PI * 2, y = cutY(az), R = hr(a, y) + off; return [c[0] + Math.sin(az) * R, y, c[2] + Math.cos(az) * R]; };
  for (let i = 0; i < NA * 2; i++) {
    const a = i / 2, b = (i + 1) / 2;
    rim.push(...edge(a, 0), ...edge(a, -THICK), ...edge(b, -THICK), ...edge(a, 0), ...edge(b, -THICK), ...edge(b, 0));
  }
  const rimG = new T.BufferGeometry(); rimG.setAttribute("position", new T.Float32BufferAttribute(rim, 3)); rimG.computeVertexNormals();
  shell.add(new T.Mesh(rimG, mats.shell));
  // the visor across the eyes: from the nose's bridge to over the brows, a third of the way round the front
  const visorTop = Math.max(browY + 0.008, eyeY + 0.03), visorBot = Math.min(noseY + 0.004, eyeY - 0.02);
  const vs = NA * (62 / 360);
  shell.add(new T.Mesh(patch(-vs, vs, 6, visorTop, () => visorBot, 0.0015), mats.visor));
  // the stripe over the top, front (from the visor) to back
  const sw = NA * (4.5 / 360);
  shell.add(new T.Mesh(patch(-sw, sw, 20, top + 0.0008, () => visorTop + 0.004, 0.001), mats.stripe));
  shell.add(new T.Mesh(patch(NA / 2 - sw, NA / 2 + sw, 20, top + 0.0008, () => eyeY, 0.001, false, 1.7), mats.stripe));
  return shell;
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
