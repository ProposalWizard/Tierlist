/**
 * ONE WAY TO PUT AN ITEM ON A PERSON (docs/plans/ACCESSORY_FIT.md, Harry 3 Dec 2026: "across all accessories and
 * things that sit on people's heads/bodies you seem to struggle, why is this?").
 *
 *   bodyFit(T, p)                         this body's measured sockets (fitData.json, made once by
 *                                         scripts/fit3d/measure-bodies.mts; a body not in it is measured now)
 *   attachToPerson(T, p, item, socket, mode)
 *                                         the item onto the body, in the body's own bind space, carried by the
 *                                         same bones, in the same shares, as the skin under it
 *
 * Why it is done this way (each of these went wrong at least once before):
 *   1. Every size and point is read in the BIND space, the body file's own, never off the body as it stands. So
 *      it does not matter which clip he is in, where he stands or when the item is put on.
 *   2. An item is carried like the skin it sits on. A face point is carried about 70% by the Head bone and 30% by
 *      the neck, so glasses all on the Head bone slid off the face when the head turned. Here, glasses take the
 *      face's shares, a cap the skull's, a helmet the skull's at the top and the jaw's at the chin, a watch the
 *      wrist's, a phone the hand's.
 *   3. The bones' drawn scales (a Style A head is drawn 1.1 x, its neck thicker) reach the item the same way they
 *      reach the skin, so no margin has to guess them.
 *
 * Fit modes (what each reads in the table):
 *   aroundHead   helmet, hood        the head's cage (skull, face, jaw and chin), skull shares → jaw shares by height
 *   onCrown      cap, hat, headband  the cage and the brow, skull shares (it presses hair: style3d/toon/accessories.ts)
 *   onFace       glasses             the face's relief and the side of the head, face shares
 *   onWrist      watch, band         the wrist ring, the wrist's shares
 *   neck         chain, scarf        the neck ring, the neck's shares
 *   inHand       phone, cup, pen     the grip (in the palm, along the fingers), all on the hand bone
 *
 * v2 (the game way, docs/plans/ACCESSORY_FIT.md): head items are modelled once (./rigid.ts) and put on with one
 * scale and one offset from the table; a builder that marks its object `userData.cover = { press, hideHair }`
 * gets the hair under it pressed in or hidden (./cover.ts), and remove() gives it back.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import FIT from "./fitData.json";
import { coverHead, type Press } from "./cover";
import { measureBody, type BodyFit, type BodySource, type HeadFit, type RingFit, type GripFit, type V3 } from "./measure";

type Three = typeof import("three");

export type FitMode = "aroundHead" | "onCrown" | "onFace" | "onWrist" | "neck" | "inHand";
export type SocketName = "head" | "wristL" | "wristR" | "neck" | "gripL" | "gripR";

interface FitTable { v: number; bodies: Record<string, BodyFit>; scalps: Record<string, string>; hairMatch: Record<string, Record<string, { lift: number; inMm: number; outMm: number }>> }
export const FIT_TABLE = FIT as unknown as FitTable;

/** A body's points, weights and joints in its bind space (the same numbers the build script measures). */
export function bodySourceOf(p: Person3D): BodySource {
  const g = p.body.geometry;
  const pa = g.getAttribute("position") as THREE.BufferAttribute, si = g.getAttribute("skinIndex") as THREE.BufferAttribute, sw = g.getAttribute("skinWeight") as THREE.BufferAttribute;
  const n = pa.count, pos = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = pa.getX(i); pos[i * 3 + 1] = pa.getY(i); pos[i * 3 + 2] = pa.getZ(i);
    let t = 0;
    for (let k = 0; k < 4; k++) { SI[i * 4 + k] = si.getComponent(i, k); SW[i * 4 + k] = sw.getComponent(i, k); t += SW[i * 4 + k]; }
    for (let k = 0; k < 4; k++) SW[i * 4 + k] /= t || 1;
  }
  const idx = g.index ? Uint32Array.from(g.index.array as ArrayLike<number>) : Uint32Array.from({ length: n }, (_, i) => i);
  const meta = p.meta as unknown as { joints?: Record<string, V3>; face?: { chinY: number; eyeY: number; browY: number }; hands?: BodySource["hands"] };
  return { pos, si: SI, sw: SW, idx, bones: p.body.skeleton.bones.map((b) => b.name), joints: meta.joints ?? {}, face: meta.face ?? { chinY: 0, eyeY: 0, browY: 0 }, hands: meta.hands };
}

const measured = new WeakMap<THREE.BufferGeometry, BodyFit>();
/**
 * This body's fit. From the table by its file's name when the body is as the file is (proportions "a"); a body
 * rebuilt to other proportions, or a file not in the table, is measured now (once per geometry, about 30 ms).
 */
export function bodyFit(p: Person3D): BodyFit | null {
  const file = String((p.meta as { file?: string }).file ?? "");
  const asFile = !p.prop || p.prop === "a";
  if (asFile && FIT_TABLE.bodies[file]) return FIT_TABLE.bodies[file];
  const g = p.body.geometry;
  let f = measured.get(g);
  if (!f) {
    const src = bodySourceOf(p);
    if (!Object.keys(src.joints).length) return null;
    try { f = measureBody(src); } catch { return null; }
    measured.set(g, f);
  }
  return f;
}

/** mm → metres. */
export const M = (v: V3): [number, number, number] => [v[0] / 1000, v[1] / 1000, v[2] / 1000];

/**
 * A joint's position in the body's bind space: the file's own joint table (people3d.ts meta.joints, metres, the
 * same space as the body's points; no pose, no clip, no root). (Not the skeleton's bone inverses: the body hangs
 * under an armature drawn at 1/100, and three keeps the mesh's bind-matrix inverse as its CURRENT world, so those
 * give the joint in another unit.)
 */
export function bindJoint(T: Three, p: Person3D, name: string): THREE.Vector3 | null {
  const j = (p.meta as unknown as { joints?: Record<string, V3> }).joints?.[name];
  return j ? new T.Vector3(j[0], j[1], j[2]) : null;
}

/** Named shares → the body skeleton's bone indices (four kept, normalised). */
export function sharesToSkin(p: Person3D, w: [string, number][]): [number[], number[]] {
  const bones = p.body.skeleton.bones;
  const top = w.map(([n, s]) => [bones.findIndex((b) => b.name === n), s] as [number, number]).filter(([i]) => i >= 0).slice(0, 4);
  const sum = top.reduce((t, e) => t + e[1], 0) || 1;
  const si = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  top.forEach(([b, s], q) => { si[q] = b; sw[q] = s / sum; });
  if (!top.length) { si[0] = Math.max(0, bones.findIndex((b) => b.name === "Head")); sw[0] = 1; }
  return [si, sw];
}

/** Two shares blended (t 0 → a, 1 → b). */
export function blendShares(a: [string, number][], b: [string, number][], t: number): [string, number][] {
  const m = new Map<string, number>();
  for (const [n, s] of a) m.set(n, (m.get(n) ?? 0) + s * (1 - t));
  for (const [n, s] of b) m.set(n, (m.get(n) ?? 0) + s * t);
  return Array.from(m.entries()).sort((x, y) => y[1] - x[1]).slice(0, 4);
}

/** How a vertex is carried: constant shares, or shares by its bind-space position. */
export type Carry = [string, number][] | ((at: THREE.Vector3) => [string, number][]);

/** The shares a socket carries an item with, for a fit mode. */
export function carryFor(fit: BodyFit, socket: SocketName, mode: FitMode): Carry {
  const h = fit.head;
  if (socket === "head") {
    if (mode === "onFace") return h.fw;
    if (mode === "aroundHead") {
      // the skull's shares down to the eyes, then towards the jaw's by the chin
      const top = (h.eye[1] + 0.02 * 1000) / 1000, bot = h.chin[1] / 1000;
      return (at) => blendShares(h.cw, h.jw, Math.max(0, Math.min(1, (top - at.y) / Math.max(0.01, top - bot))) * 0.85);
    }
    return h.cw;
  }
  if (socket === "gripL" || socket === "gripR") return [[fit[socket].bone, 1]];
  return (fit[socket] as RingFit).w;
}

/** The socket's frame in bind space: origin, and three axes (x across, y up / along, z out / forward). */
export function socketFrame(T: Three, fit: BodyFit, socket: SocketName): THREE.Matrix4 {
  const v = (a: V3) => new T.Vector3(a[0], a[1], a[2]);
  if (socket === "head") {
    const h: HeadFit = fit.head;
    return new T.Matrix4().makeTranslation(h.c[0] / 1000, h.c[1] / 1000, h.c[2] / 1000);
  }
  if (socket === "gripL" || socket === "gripR") {
    // y along the fingers, z out of the palm, x the thumb's side
    const g: GripFit = fit[socket];
    const y = v(g.along).normalize(), z = v(g.palm).normalize();
    z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new T.Vector3().crossVectors(y, z).normalize();
    return new T.Matrix4().makeBasis(x, y, z).setPosition(g.p[0] / 1000, g.p[1] / 1000, g.p[2] / 1000);
  }
  // a ring: y along the arm / neck, z its reference side (the back of the wrist; the front of the neck)
  const r = fit[socket] as RingFit;
  const y = v(r.axis).normalize(), z = v(r.ref).normalize();
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = new T.Vector3().crossVectors(y, z).normalize();
  return new T.Matrix4().makeBasis(x, y, z).setPosition(r.c[0] / 1000, r.c[1] / 1000, r.c[2] / 1000);
}

/** What a builder gets: the fit, the socket's frame, and the body's bind joints. */
export interface FitContext { T: Three; p: Person3D; fit: BodyFit; frame: THREE.Matrix4; joint(name: string): THREE.Vector3 | null }
/** An item: a ready object made in the socket's frame, or a builder that makes it in bind space from the fit. */
export type FitItem = THREE.Object3D | ((ctx: FitContext) => THREE.Object3D | null);

export interface Attached {
  /** The skinned meshes (one per mesh of the item, its own material kept), children of the body's parent. */
  meshes: THREE.SkinnedMesh[];
  remove(): void;
}

/**
 * Put an item on a person. The item's meshes become skinned meshes on his skeleton, every vertex carried as the
 * socket's skin is (carryFor), so the item stays where it was put in every pose, clip and turn of the head. An
 * Object3D is placed in the socket's frame (socketFrame); a builder makes its own bind-space geometry from the fit.
 */
export function attachToPerson(T: Three, p: Person3D, item: FitItem, socket: SocketName, mode: FitMode, opts: { name?: string; carry?: Carry } = {}): Attached | null {
  const parent = p.body.parent;
  const fit = bodyFit(p);
  if (!parent || !fit) return null;
  const frame = socketFrame(T, fit, socket);
  const built = typeof item === "function" ? item({ T, p, fit, frame, joint: (n) => bindJoint(T, p, n) }) : item;
  if (!built) return null;
  // an object made in the socket's frame goes into bind space through it; a builder's is in bind space already
  const place = typeof item === "function" ? new T.Matrix4() : frame;
  built.updateMatrixWorld(true);
  const rootInv = built.parent ? built.parent.matrixWorld.clone().invert() : new T.Matrix4();
  const carry = opts.carry ?? carryFor(fit, socket, mode);
  const meshes: THREE.SkinnedMesh[] = [];
  const at = new T.Vector3();
  built.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
    g.applyMatrix4(place.clone().multiply(rootInv).multiply(m.matrixWorld));
    const n = g.getAttribute("position").count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    const fixed = typeof carry === "function" ? null : sharesToSkin(p, carry);
    const cache = new Map<string, [number[], number[]]>();
    for (let i = 0; i < n; i++) {
      let s = fixed;
      if (!s) {
        at.fromBufferAttribute(g.getAttribute("position") as THREE.BufferAttribute, i);
        const sh = (carry as (a: THREE.Vector3) => [string, number][])(at);
        const key = sh.map(([b, w]) => `${b}${w.toFixed(2)}`).join();
        s = cache.get(key) ?? sharesToSkin(p, sh);
        cache.set(key, s);
      }
      for (let q = 0; q < 4; q++) { SI[i * 4 + q] = s[0][q]; SW[i * 4 + q] = s[1][q]; }
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(SW, 4));
    g.computeBoundingSphere();
    const sm = new T.SkinnedMesh(g, m.material);
    sm.name = opts.name ?? (m.name || `Worn:${mode}`);
    sm.userData = { ...m.userData, worn: mode };
    sm.frustumCulled = false;
    sm.castShadow = m.castShadow || p.body.castShadow;
    sm.renderOrder = m.renderOrder;
    parent.add(sm);
    sm.bind(p.body.skeleton, p.body.bindMatrix);
    meshes.push(sm);
  });
  // an item that covers the head (a helmet, a cap): the hair under it is pressed in, or hidden (./cover.ts)
  const cover = built.userData?.cover as { press: Press; hideHair?: boolean } | undefined;
  const undo = cover ? coverHead(T, p, cover.press, { hideHair: cover.hideHair }).undo : null;
  return { meshes, remove() { for (const m of meshes) { m.parent?.remove(m); m.geometry.dispose(); } undo?.(); } };
}

/** Bake one ready bind-space geometry (colours and all) as a skinned mesh with per-vertex shares (accessories.ts). */
export function skinShares(T: Three, p: Person3D, g: THREE.BufferGeometry, carry: Carry): THREE.BufferGeometry {
  const n = g.getAttribute("position").count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const fixed = typeof carry === "function" ? null : sharesToSkin(p, carry);
  const at = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const s = fixed ?? sharesToSkin(p, (carry as (a: THREE.Vector3) => [string, number][])(at.fromBufferAttribute(g.getAttribute("position") as THREE.BufferAttribute, i)));
    for (let q = 0; q < 4; q++) { SI[i * 4 + q] = s[0][q]; SW[i * 4 + q] = s[1][q]; }
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(SW, 4));
  return g;
}

